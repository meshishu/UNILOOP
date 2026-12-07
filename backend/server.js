const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const config = require("./config");
const db = require("./lib/db");
const { HttpError, readJson, parseCookies, rateLimit } = require("./lib/http");
const { userForToken, now } = require("./lib/security");

// ---- route table ----
const routes = [];
for (const file of ["auth", "products", "marketplace", "admin", "payments"]) {
  for (const [method, pattern, handler, opts = {}] of require(`./routes/${file}`)) {
    const keys = [];
    const re = new RegExp("^" + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "/?$");
    routes.push({ method, re, keys, handler, opts });
  }
}
routes.push({ method: "GET", re: /^\/health\/?$/, keys: [], handler: () => ({ ok: true, time: now() }), opts: {} });

const LIMITS = { auth: [10, 15 * 60e3], write: [60, 60e3], upload: [20, 60e3] };
const MIME = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp" };

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  res.setHeader("Cache-Control", "no-store");
  if (config.isProd) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
}

function send(res, status, data, extra = {}) {
  const body = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data));
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": body.length, ...extra });
  res.end(body);
}

function createServer() {
  return http.createServer(async (req, res) => {
    setSecurityHeaders(res);
    const url = new URL(req.url, "http://localhost");
    const origin = req.headers.origin;
    const ip = req.socket.remoteAddress || "unknown";
    const cookies = [];

    if (origin && config.allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
    }
    if (req.method === "OPTIONS") {
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Max-Age", "600");
      res.writeHead(204); return res.end();
    }

    try {
      // Public uploaded images (verification documents are NOT here — they live in /private).
      const up = url.pathname.match(/^\/uploads\/([a-f0-9]{32})\.(jpg|png|gif|webp)$/);
      if (req.method === "GET" && up) {
        const file = path.join(config.uploadDir, "public", `${up[1]}.${up[2]}`);
        if (!fs.existsSync(file)) throw new HttpError(404, "Not found");
        const buf = fs.readFileSync(file);
        res.writeHead(200, { "Content-Type": MIME[up[2]], "Content-Length": buf.length,
          "Cache-Control": "public, max-age=31536000, immutable", "Cross-Origin-Resource-Policy": "cross-origin" });
        return res.end(buf);
      }

      if (!url.pathname.startsWith("/api/") && url.pathname !== "/api") throw new HttpError(404, "Not found");
      const pathname = url.pathname.slice(4) || "/";

      if (!rateLimit(`${ip}:global`, 300, 60e3)) throw new HttpError(429, "Too many requests");

      let match, params = {};
      let methodMismatch = false;
      for (const r of routes) {
        const m = pathname.match(r.re);
        if (!m) continue;
        if (r.method !== req.method) { methodMismatch = true; continue; }
        match = r; r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); break;
      }
      if (!match) throw new HttpError(methodMismatch ? 405 : 404, methodMismatch ? "Method not allowed" : "Not found");
      const { opts } = match;

      // CSRF defence in depth (cookie is also SameSite=Lax): reject cross-origin state changes.
      if (!["GET", "HEAD"].includes(req.method) && origin && !config.allowedOrigins.includes(origin))
        throw new HttpError(403, "Cross-origin request blocked");

      const token = parseCookies(req.headers.cookie).uniloop_session;
      const user = userForToken(token);
      if (opts.auth && !user) throw new HttpError(401, "Please log in to continue");
      if (opts.admin && user?.role !== "admin") throw new HttpError(403, "Admin access required");

      if (opts.rate) {
        const [max, win] = LIMITS[opts.rate];
        if (!rateLimit(`${user?.id || ip}:${opts.rate}`, max, win)) throw new HttpError(429, "Too many attempts, please slow down");
      }

      const body = ["POST", "PATCH", "PUT", "DELETE"].includes(req.method) && !opts.rawBody ? await readJson(req) : {};
      const query = Object.fromEntries(url.searchParams);
      const result = await match.handler({
        req, res, params, query, body, user, token, ip, headers: req.headers,
        setCookie: (c) => cookies.push(c),
      });

      const extra = cookies.length ? { "Set-Cookie": cookies } : {};
      if (result === undefined) { res.writeHead(204, extra); return res.end(); }
      if (result && result.raw) {
        res.writeHead(200, { "Content-Type": result.contentType, "Content-Length": result.raw.length, ...extra });
        return res.end(result.raw);
      }
      if (result && typeof result.status === "number" && "data" in result) return send(res, result.status, result.data, extra);
      return send(res, 200, result, extra);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message, ...(e.details ? { details: e.details } : {}) });
      console.error("[error]", req.method, req.url, e);
      return send(res, 500, { error: "Internal server error" });
    }
  });
}

function sweep() {
  const t = now();
  db.run("UPDATE products SET boost=0 WHERE boost=1 AND boost_expires_at IS NOT NULL AND boost_expires_at < ?", t);
  db.run("UPDATE products SET featured=0 WHERE featured=1 AND featured_until IS NOT NULL AND featured_until < ?", t);
  db.run("DELETE FROM sessions WHERE expires_at < ?", t);
  db.run("DELETE FROM password_resets WHERE expires_at < ?", t);
  db.run("UPDATE offers SET status='expired', updated_at=? WHERE status IN ('pending','countered') AND updated_at < ?", t, new Date(Date.now() - 48 * 3600e3).toISOString());
}

if (require.main === module) {
  sweep();
  setInterval(sweep, 10 * 60e3).unref();
  createServer().listen(config.port, () => console.log(`UNI LOOP API listening on http://localhost:${config.port}/api`));
}
module.exports = { createServer, sweep };

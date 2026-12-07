const config = require("../config");

class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}
const bad = (m, d) => new HttpError(400, m, d);

function readRaw(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0, tooBig = false; const chunks = [];
    req.on("data", c => { size += c.length; if (size > limit) tooBig = true; else chunks.push(c); });
    req.on("end", () => tooBig ? reject(new HttpError(413, "Payload too large")) : resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
async function readJson(req, limit = 1_000_000) {
  const buf = await readRaw(req, limit);
  if (!buf.length) return {};
  try { const v = JSON.parse(buf.toString("utf8")); return v && typeof v === "object" ? v : {}; }
  catch { throw bad("Invalid JSON body"); }
}

function parseCookies(header = "") {
  const out = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("="); if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function cookie(name, value, maxAgeSec) {
  let c = `${name}=${encodeURIComponent(value)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSec}`;
  if (config.cookieDomain) c += `; Domain=${config.cookieDomain}`;
  if (config.isProd) c += "; Secure";
  return c;
}

const buckets = new Map();
function rateLimit(key, max, windowMs) {
  if (config.rateLimitDisabled) return true;
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter(t => now - t < windowMs);
  if (hits.length >= max) { buckets.set(key, hits); return false; }
  hits.push(now); buckets.set(key, hits); return true;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (!v.some(t => now - t < 900_000)) buckets.delete(k); }, 300_000).unref();

module.exports = { HttpError, bad, readRaw, readJson, parseCookies, cookie, rateLimit };

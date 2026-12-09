const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const db = require("../lib/db");
const config = require("../config");
const { HttpError, bad, readRaw } = require("../lib/http");
const v = require("../lib/validate");
const sec = require("../lib/security");
const { PRODUCT_SELECT, attachImages } = require("../lib/serialize");

const CONDITIONS = ["new", "like-new", "good", "fair", "used"];
const VISIBLE = `p.status IN ('active','reserved') AND p.moderation_status='approved' AND u.banned=0`;
const esc = (s) => s.replace(/[\\%_]/g, "\\$&");

function listProducts(query) {
  const where = [VISIBLE], params = [];
  if (query.q) {
    const like = `%${esc(String(query.q).slice(0, 100))}%`;
    where.push(`(p.title LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\' OR p.brand LIKE ? ESCAPE '\\'
      OR p.category LIKE ? ESCAPE '\\' OR p.location LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR un.name LIKE ? ESCAPE '\\')`);
    params.push(like, like, like, like, like, like, like);
  }
  if (query.category) { where.push("p.category = ?"); params.push(String(query.category)); }
  if (query.subcategory) { where.push("p.subcategory = ?"); params.push(String(query.subcategory)); }
  if (query.minPrice) {
    const min = Number(query.minPrice);
    if (Number.isFinite(min) && min >= 0) { where.push("p.price >= ?"); params.push(min); }
  }
  if (query.maxPrice) {
    const max = Number(query.maxPrice);
    if (Number.isFinite(max) && max >= 0) { where.push("p.price <= ?"); params.push(max); }
  }
  if (query.condition) {
    const list = String(query.condition).split(",").filter(c => CONDITIONS.includes(c));
    if (list.length) { where.push(`p.condition IN (${list.map(() => "?").join(",")})`); params.push(...list); }
  }
  if (query.university) { where.push("p.university_id = ?"); params.push(String(query.university)); }
  if (query.location) { where.push("p.location LIKE ? ESCAPE '\\'"); params.push(`%${esc(String(query.location))}%`); }
  if (query.verifiedOnly === "true") where.push("u.verified = 1");
  if (query.featured === "true") where.push("p.featured = 1");
  if (query.seller) { where.push("p.seller_id = ?"); params.push(String(query.seller)); }
  if (query.listedWithinDays) {
    const days = Number(query.listedWithinDays);
    if (Number.isFinite(days) && days > 0 && days <= 3650) {
      where.push("p.created_at >= ?");
      params.push(new Date(Date.now() - days * 864e5).toISOString());
    }
  }
  const n = new Date().toISOString();
  const order = {
    newest: "p.created_at DESC",
    price_asc: "p.price ASC",
    price_desc: "p.price DESC",
    popular: "p.views DESC",
    relevance: `(CASE WHEN p.boost=1 AND p.boost_expires_at > '${n}' THEN 2 WHEN p.featured=1 THEN 1 ELSE 0 END) DESC, p.created_at DESC`,
  }[query.sort] || `(CASE WHEN p.boost=1 AND p.boost_expires_at > '${n}' THEN 2 WHEN p.featured=1 THEN 1 ELSE 0 END) DESC, p.created_at DESC`;
  const limit = Math.min(Math.max(parseInt(query.limit) || 24, 1), 60);
  const page = Math.max(parseInt(query.page) || 1, 1);
  const from = `FROM products p JOIN users u ON u.id=p.seller_id LEFT JOIN universities un ON un.id=p.university_id WHERE ${where.join(" AND ")}`;
  const total = db.get(`SELECT COUNT(*) c ${from}`, ...params).c;
  const rows = db.all(`${PRODUCT_SELECT} WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT ? OFFSET ?`, ...params, limit, (page - 1) * limit);
  return { total, page, limit, items: attachImages(rows) };
}

function parseProductInput(body, existing) {
  const out = {};
  const has = (k) => body[k] !== undefined;
  if (!existing || has("title")) out.title = v.str(body.title, "title", { min: 3, max: 120 });
  if (!existing || has("description")) out.description = v.str(body.description, "description", { min: 10, max: 5000 });
  if (!existing || has("category")) {
    out.category = v.str(body.category, "category", { max: 40 });
    if (!db.get("SELECT 1 FROM categories WHERE slug=? AND active=1", out.category)) throw bad("Unknown category");
  }
  if (!existing || has("price")) out.price = v.num(body.price, "price", { min: 0, max: 10_000_000 });
  if (has("originalPrice")) out.original_price = v.num(body.originalPrice, "originalPrice", { min: 0, max: 10_000_000, required: false });
  if (!existing || has("condition")) out.condition = v.oneOf(body.condition, "condition", CONDITIONS);
  if (has("subcategory")) out.subcategory = v.str(body.subcategory, "subcategory", { max: 60, required: false });
  if (has("brand")) out.brand = v.str(body.brand, "brand", { max: 60, required: false });
  if (!existing || has("location")) out.location = v.str(body.location, "location", { min: 2, max: 120 });
  if (has("universityId")) {
    out.university_id = body.universityId ? v.str(body.universityId, "universityId", { max: 40 }) : null;
    if (out.university_id && !db.get("SELECT 1 FROM universities WHERE id=?", out.university_id)) throw bad("Unknown university");
  }
  if (has("negotiable")) out.negotiable = v.bool(body.negotiable, true);
  if (has("images") || !existing) {
    if (!Array.isArray(body.images) || body.images.length < 1 || body.images.length > 8) throw bad("Provide 1–8 images");
    out.images = body.images.map(v.imageUrl);
  }
  const op = Object.hasOwn(out, "original_price") ? out.original_price : existing?.original_price;
  const pr = Object.hasOwn(out, "price") ? out.price : existing?.price;
  if (op != null && pr != null && op < pr) throw bad("originalPrice cannot be lower than price");
  return out;
}

function writeImages(productId, urls) {
  db.run("DELETE FROM product_images WHERE product_id=?", productId);
  urls.forEach((u, i) => db.run("INSERT INTO product_images (product_id,url,position) VALUES (?,?,?)", productId, u, i));
}

const MAGIC = [
  { ext: "jpg", test: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: "png", test: b => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: "gif", test: b => b.subarray(0, 4).toString("latin1") === "GIF8" },
  { ext: "webp", test: b => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" },
  { ext: "pdf", test: b => b.subarray(0, 5).toString("latin1") === "%PDF-", docOnly: true },
];

module.exports = [
  ["GET", "/categories", () => db.all("SELECT slug,name,icon FROM categories WHERE active=1 ORDER BY rowid")],

  ["GET", "/products", ({ query }) => listProducts(query)],

  ["GET", "/products/:id", ({ params, user }) => {
    const row = db.get(`${PRODUCT_SELECT} WHERE p.id=?`, params.id);
    const isOwner = row && user && user.id === row.seller_id;
    const isAdmin = user?.role === "admin";
    const visible = row && ["active", "reserved", "sold"].includes(row.status) && row.moderation_status === "approved" && !row.seller_banned;
    if (!row || (!visible && !isOwner && !isAdmin)) throw new HttpError(404, "Listing not found");
    if (!isOwner) db.run("UPDATE products SET views = views + 1 WHERE id=?", params.id);
    return { product: attachImages([row])[0] };
  }],

  ["GET", "/products/:id/similar", ({ params }) => {
    const p = db.get("SELECT id,category FROM products WHERE id=?", params.id);
    if (!p) throw new HttpError(404, "Listing not found");
    const rows = db.all(`${PRODUCT_SELECT} WHERE ${VISIBLE} AND p.category=? AND p.id<>? ORDER BY p.created_at DESC LIMIT 6`, p.category, p.id);
    return { items: attachImages(rows) };
  }],

  ["POST", "/products", ({ user, body }) => {
    const d = parseProductInput(body, null);
    const status = v.oneOf(body.status ?? "active", "status", ["draft", "active"]);
    const id = sec.uid(), now = sec.now();
    db.tx(() => {
      db.run(`INSERT INTO products (id,seller_id,title,description,category,subcategory,price,original_price,condition,brand,location,university_id,
                status,moderation_status,featured,boost,negotiable,views,created_at,updated_at)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'approved',0,0,?,0,?,?)`,
        id, user.id, d.title, d.description, d.category, d.subcategory, d.price, d.original_price, d.condition, d.brand,
        d.location, d.university_id ?? user.university_id, status, d.negotiable ?? 1, now, now);
      writeImages(id, d.images);
    });
    return { status: 201, data: { product: attachImages([db.get(`${PRODUCT_SELECT} WHERE p.id=?`, id)])[0] } };
  }, { auth: true }],

  ["PATCH", "/products/:id", ({ user, params, body }) => {
    const p = db.get("SELECT * FROM products WHERE id=?", params.id);
    if (!p) throw new HttpError(404, "Listing not found");
    if (p.seller_id !== user.id && user.role !== "admin") throw new HttpError(403, "You can only edit your own listings");
    if (p.status === "removed" && user.role !== "admin") throw new HttpError(403, "Removed listings cannot be edited or restored by sellers");
    const d = parseProductInput(body, p);
    let status = p.status;
    if (body.status !== undefined) {
      status = v.oneOf(body.status, "status", ["draft", "active", "sold"]);
      if (p.status === "reserved" && status !== "reserved" && user.role !== "admin") {
        throw new HttpError(409, "Reserved listings must be completed or cancelled from My sales");
      }
    }
    db.tx(() => {
      const cols = Object.keys(d).filter(k => k !== "images");
      const sets = [...cols.map(c => `${c}=?`), "status=?", "updated_at=?"].join(", ");
      db.run(`UPDATE products SET ${sets} WHERE id=?`, ...cols.map(c => d[c]), status, sec.now(), p.id);
      if (d.images) writeImages(p.id, d.images);
    });
    return { product: attachImages([db.get(`${PRODUCT_SELECT} WHERE p.id=?`, p.id)])[0] };
  }, { auth: true }],

  ["DELETE", "/products/:id", ({ user, params }) => {
    const p = db.get("SELECT seller_id FROM products WHERE id=?", params.id);
    if (!p) throw new HttpError(404, "Listing not found");
    if (p.seller_id !== user.id && user.role !== "admin") throw new HttpError(403, "You can only delete your own listings");
    db.run("UPDATE products SET status='removed', updated_at=? WHERE id=?", sec.now(), params.id);
    return { ok: true };
  }, { auth: true }],

  ["GET", "/me/listings", ({ user }) => ({
    items: attachImages(db.all(`${PRODUCT_SELECT} WHERE p.seller_id=? AND p.status<>'removed' ORDER BY p.created_at DESC`, user.id)),
  }), { auth: true }],

  // Raw binary upload (Content-Type: image/*). ?private=1 stores a verification
  // document outside the public directory (owner + admin access only).
  ["POST", "/uploads", async ({ req, user, query }) => {
    const buf = await readRaw(req, 5 * 1024 * 1024);
    if (buf.length < 12) throw bad("Empty or invalid file");
    const kind = MAGIC.find(m => m.test(buf));
    const isPrivate = query.private === "1";
    if (!kind || (kind.docOnly && !isPrivate)) throw bad("Unsupported file type (JPEG, PNG, WebP or GIF; PDF for verification documents)");
    const name = `${crypto.randomBytes(16).toString("hex")}.${kind.ext}`;
    const dir = path.join(config.uploadDir, isPrivate ? "private" : "public");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), buf);
    return { status: 201, data: isPrivate ? { path: `private/${name}` } : { url: `/uploads/${name}` } };
  }, { auth: true, rate: "upload", rawBody: true }],
];

const fs = require("node:fs");
const path = require("node:path");
const db = require("../lib/db");
const config = require("../config");
const { HttpError, bad } = require("../lib/http");
const v = require("../lib/validate");
const sec = require("../lib/security");
const notify = require("../lib/notify");
const { PRODUCT_SELECT, attachImages } = require("../lib/serialize");

const A = { auth: true, admin: true };
const page = (q) => ({ limit: Math.min(Math.max(parseInt(q.limit) || 50, 1), 200), offset: (Math.max(parseInt(q.page) || 1, 1) - 1) * (Math.min(Math.max(parseInt(q.limit) || 50, 1), 200)) });
const daily = (table, col, extra = "") => db.all(
  `SELECT substr(${col},1,10) AS day, COUNT(*) AS count FROM ${table}
   WHERE ${col} >= ? ${extra} GROUP BY day ORDER BY day`, new Date(Date.now() - 30 * 864e5).toISOString());

module.exports = [
  ["GET", "/admin/stats", () => {
    const c = (sql, ...p) => db.get(sql, ...p).c;
    return {
      totalUsers: c("SELECT COUNT(*) c FROM users WHERE role='user'"),
      verifiedStudents: c("SELECT COUNT(*) c FROM users WHERE verified=1 AND role='user'"),
      activeListings: c("SELECT COUNT(*) c FROM products WHERE status='active' AND moderation_status='approved'"),
      soldProducts: c("SELECT COUNT(*) c FROM products WHERE status='sold'"),
      transactions: c("SELECT COUNT(*) c FROM transactions WHERE kind='sale'"),
      completedTransactions: c("SELECT COUNT(*) c FROM transactions WHERE kind='sale' AND status='completed'"),
      revenue: db.get("SELECT COALESCE(SUM(amount),0) s FROM transactions WHERE kind<>'sale' AND payment_status='paid'").s,
      openReports: c("SELECT COUNT(*) c FROM reports WHERE status IN ('open','reviewing')"),
      pendingVerifications: c("SELECT COUNT(*) c FROM verification_requests WHERE status='pending'"),
      featuredListings: c("SELECT COUNT(*) c FROM products WHERE featured=1 AND status='active'"),
    };
  }, A],

  ["GET", "/admin/analytics", () => ({
    usersOverTime: daily("users", "created_at"),
    listingsOverTime: daily("products", "created_at"),
    salesOverTime: daily("transactions", "completed_at", "AND kind='sale' AND status='completed'"),
    revenueOverTime: db.all(`SELECT substr(created_at,1,10) AS day, SUM(amount) AS amount FROM transactions
      WHERE kind<>'sale' AND payment_status='paid' AND created_at >= ? GROUP BY day ORDER BY day`, new Date(Date.now() - 30 * 864e5).toISOString()),
    categories: db.all("SELECT category, COUNT(*) AS count FROM products WHERE status<>'removed' GROUP BY category ORDER BY count DESC"),
    reportsByStatus: db.all("SELECT status, COUNT(*) AS count FROM reports GROUP BY status"),
    revenueByKind: db.all("SELECT kind, SUM(amount) AS amount FROM transactions WHERE kind<>'sale' AND payment_status='paid' GROUP BY kind"),
  }), A],

  // ---- users ----
  ["GET", "/admin/users", ({ query }) => {
    const like = `%${String(query.q || "").replace(/[\\%_]/g, "\\$&")}%`;
    const { limit, offset } = page(query);
    return { items: db.all(`SELECT u.id,u.name,u.email,u.role,u.verified,u.verification_status AS verificationStatus,u.banned,u.rating,u.created_at AS createdAt,
        un.name AS university FROM users u LEFT JOIN universities un ON un.id=u.university_id
        WHERE (u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\') ORDER BY u.created_at DESC LIMIT ? OFFSET ?`, like, like, limit, offset) };
  }, A],
  ["POST", "/admin/users/:id/ban", ({ user, params, body }) => {
    const t = db.get("SELECT id,role FROM users WHERE id=?", params.id);
    if (!t) throw new HttpError(404, "User not found");
    if (t.id === user.id || t.role === "admin") throw new HttpError(403, "Admins cannot be suspended");
    const banned = v.bool(body.banned, true);
    db.tx(() => {
      db.run("UPDATE users SET banned=? WHERE id=?", banned, t.id);
      if (banned) db.run("DELETE FROM sessions WHERE user_id=?", t.id);
    });
    return { id: t.id, banned: !!banned };
  }, A],

  // ---- listings ----
  ["GET", "/admin/products", ({ query }) => {
    const where = ["1=1"], params = [];
    if (query.status) { where.push("p.status=?"); params.push(String(query.status)); }
    if (query.moderation) { where.push("p.moderation_status=?"); params.push(String(query.moderation)); }
    const { limit, offset } = page(query);
    return { items: attachImages(db.all(`${PRODUCT_SELECT} WHERE ${where.join(" AND ")} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`, ...params, limit, offset)) };
  }, A],
  ["POST", "/admin/products/:id/moderate", ({ params, body }) => {
    const p = db.get("SELECT * FROM products WHERE id=?", params.id);
    if (!p) throw new HttpError(404, "Listing not found");
    const action = v.oneOf(body.action, "action", ["approve", "reject", "remove", "restore", "feature", "unfeature"]);
    const t = sec.now();
    const u = {
      approve: ["UPDATE products SET moderation_status='approved', updated_at=? WHERE id=?"],
      reject: ["UPDATE products SET moderation_status='rejected', updated_at=? WHERE id=?"],
      remove: ["UPDATE products SET status='removed', updated_at=? WHERE id=?"],
      restore: ["UPDATE products SET status='active', moderation_status='approved', updated_at=? WHERE id=?"],
      feature: ["UPDATE products SET featured=1, updated_at=? WHERE id=?"],
      unfeature: ["UPDATE products SET featured=0, featured_until=NULL, updated_at=? WHERE id=?"],
    }[action];
    db.run(u[0], t, p.id);
    if (action === "approve") notify(p.seller_id, "listing_approved", "Listing approved", `"${p.title}" is now live.`, `/product/${p.id}`);
    if (action === "reject") notify(p.seller_id, "listing_rejected", "Listing rejected", `"${p.title}" was rejected by a moderator.`, "/profile");
    return { id: p.id, action };
  }, A],

  // ---- reports ----
  ["GET", "/admin/reports", ({ query }) => {
    const { limit, offset } = page(query);
    const where = query.status ? "WHERE r.status=?" : "";
    const params = query.status ? [String(query.status)] : [];
    return { items: db.all(`SELECT r.id,r.target_type AS targetType,r.target_id AS targetId,r.reason,r.description,r.status,r.created_at AS createdAt,
        u.name AS reporterName FROM reports r JOIN users u ON u.id=r.reporter_id ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`, ...params, limit, offset) };
  }, A],
  ["POST", "/admin/reports/:id/resolve", ({ params, body }) => {
    const status = v.oneOf(body.status, "status", ["reviewing", "resolved", "dismissed"]);
    const r = db.run("UPDATE reports SET status=? WHERE id=?", status, params.id);
    if (!r.changes) throw new HttpError(404, "Report not found");
    return { id: params.id, status };
  }, A],

  // ---- verification ----
  ["GET", "/admin/verifications", ({ query }) => {
    const status = query.status ? String(query.status) : "pending";
    return { items: db.all(`SELECT vr.id,vr.user_id AS userId,u.name AS userName,u.email AS accountEmail,un.name AS university,vr.student_id_number AS studentIdNumber,
        vr.university_email AS universityEmail,vr.email_domain_match AS emailDomainMatch,vr.document_path IS NOT NULL AS hasDocument,vr.status,vr.admin_comment AS adminComment,vr.created_at AS createdAt
        FROM verification_requests vr JOIN users u ON u.id=vr.user_id JOIN universities un ON un.id=vr.university_id
        WHERE vr.status=? ORDER BY vr.created_at`, status) };
  }, A],
  ["POST", "/admin/verifications/:id/decide", ({ params, body }) => {
    const r = db.get("SELECT * FROM verification_requests WHERE id=?", params.id);
    if (!r) throw new HttpError(404, "Request not found");
    if (r.status !== "pending") throw new HttpError(409, "This request was already reviewed");
    const decision = v.oneOf(body.decision, "decision", ["approve", "reject"]);
    const comment = v.str(body.comment, "comment", { max: 500, required: decision === "reject" });
    const approve = decision === "approve";
    db.tx(() => {
      db.run("UPDATE verification_requests SET status=?, admin_comment=?, reviewed_at=? WHERE id=?", approve ? "verified" : "rejected", comment, sec.now(), r.id);
      db.run("UPDATE users SET verified=?, verification_status=?, university_id=COALESCE(university_id, ?) WHERE id=?", approve, approve ? "verified" : "rejected", r.university_id, r.user_id);
    });
    notify(r.user_id, approve ? "verification_approved" : "verification_rejected",
      approve ? "You're verified!" : "Verification not approved",
      approve ? "Your Verified Student badge is now live." : `Reason: ${comment}`, "/profile");
    return { id: r.id, status: approve ? "verified" : "rejected" };
  }, A],
  // Private document: only the owner or an admin may read it.
  ["GET", "/verification/:id/document", ({ user, params }) => {
    const r = db.get("SELECT user_id, document_path FROM verification_requests WHERE id=?", params.id);
    if (!r || !r.document_path || (r.user_id !== user.id && user.role !== "admin")) throw new HttpError(404, "Document not found");
    const file = path.join(config.uploadDir, path.basename(path.dirname(r.document_path)), path.basename(r.document_path));
    if (!file.startsWith(config.uploadDir) || !fs.existsSync(file)) throw new HttpError(404, "Document not found");
    const ext = path.extname(file).slice(1);
    return { raw: fs.readFileSync(file), contentType: ext === "pdf" ? "application/pdf" : `image/${ext === "jpg" ? "jpeg" : ext}` };
  }, { auth: true }],

  // ---- money ----
  ["GET", "/admin/transactions", ({ query }) => {
    const { limit, offset } = page(query);
    return { items: db.all(`SELECT t.id,t.kind,t.amount,t.status,t.payment_status AS paymentStatus,t.created_at AS createdAt,
        b.name AS buyerName,s.name AS sellerName,p.title AS productTitle
        FROM transactions t JOIN users b ON b.id=t.buyer_id LEFT JOIN users s ON s.id=t.seller_id LEFT JOIN products p ON p.id=t.product_id
        ORDER BY t.created_at DESC LIMIT ? OFFSET ?`, limit, offset) };
  }, A],
  ["GET", "/admin/revenue", () => ({
    total: db.get("SELECT COALESCE(SUM(amount),0) s FROM transactions WHERE kind<>'sale' AND payment_status='paid'").s,
    byKind: db.all("SELECT kind, COUNT(*) AS orders, SUM(amount) AS amount FROM transactions WHERE kind<>'sale' AND payment_status='paid' GROUP BY kind"),
    plans: config.plans,
  }), A],

  // ---- categories ----
  ["GET", "/admin/categories", () => ({ items: db.all("SELECT slug,name,icon,active FROM categories ORDER BY rowid") }), A],
  ["POST", "/admin/categories", ({ body }) => {
    const name = v.str(body.name, "name", { min: 2, max: 40 });
    const slug = (body.slug ? v.str(body.slug, "slug", { max: 40 }) : name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!slug) throw bad("Invalid slug");
    if (db.get("SELECT 1 FROM categories WHERE slug=?", slug)) throw new HttpError(409, "Category already exists");
    db.run("INSERT INTO categories (slug,name,icon,active) VALUES (?,?,?,1)", slug, name, v.str(body.icon ?? "Package", "icon", { max: 40 }));
    return { status: 201, data: { slug } };
  }, A],
  ["PATCH", "/admin/categories/:slug", ({ params, body }) => {
    const c = db.get("SELECT * FROM categories WHERE slug=?", params.slug);
    if (!c) throw new HttpError(404, "Category not found");
    db.run("UPDATE categories SET name=?, icon=?, active=? WHERE slug=?",
      body.name !== undefined ? v.str(body.name, "name", { min: 2, max: 40 }) : c.name,
      body.icon !== undefined ? v.str(body.icon, "icon", { max: 40 }) : c.icon,
      body.active !== undefined ? v.bool(body.active) : c.active, c.slug);
    return { slug: c.slug };
  }, A],

  // ---- advertisements ----
  ["GET", "/advertisements", () => ({
    items: db.all("SELECT id,title,image,destination FROM advertisements WHERE active=1 AND start_date<=? AND end_date>=?", sec.now(), sec.now()),
  })],
  ["GET", "/admin/ads", () => ({ items: db.all("SELECT id,title,image,destination,active,start_date AS startDate,end_date AS endDate FROM advertisements ORDER BY start_date DESC") }), A],
  ["POST", "/admin/ads", ({ body }) => {
    const id = sec.uid();
    const dest = v.str(body.destination, "destination", { max: 300 });
    if (!/^(\/|https:\/\/)/.test(dest)) throw bad("destination must be a site path or https URL");
    db.run("INSERT INTO advertisements (id,title,image,destination,active,start_date,end_date) VALUES (?,?,?,?,?,?,?)",
      id, v.str(body.title, "title", { max: 100 }), v.imageUrl(body.image), dest, v.bool(body.active, true),
      v.str(body.startDate, "startDate", { max: 30 }), v.str(body.endDate, "endDate", { max: 30 }));
    return { status: 201, data: { id } };
  }, A],
  ["DELETE", "/admin/ads/:id", ({ params }) => { db.run("DELETE FROM advertisements WHERE id=?", params.id); return { ok: true }; }, A],
];

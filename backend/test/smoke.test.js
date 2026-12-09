// End-to-end API tests. Boots the real server against a throwaway SQLite DB.
const os = require("node:os"), path = require("node:path"), fs = require("node:fs"), crypto = require("node:crypto");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "uniloop-"));
process.env.DB_PATH = path.join(tmp, "test.db");
process.env.UPLOAD_DIR = path.join(tmp, "uploads");
process.env.RATE_LIMIT_DISABLED = "1";
process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test";
process.env.RAZORPAY_KEY_SECRET = "keysecret_test"; // key id intentionally unset -> order creation must refuse

const config = require("../config");
const db = require("../lib/db");
const { seed, DEMO_PASSWORD, ADMIN_PASSWORD } = require("../seed");
const { createServer } = require("../server");

const ORIGIN = "http://localhost:3000";
let base;
function client() {
  let cookie = "";
  const call = async (method, url, body, opts = {}) => {
    const headers = { Origin: opts.origin ?? ORIGIN, ...(opts.headers || {}) };
    if (cookie) headers.Cookie = cookie;
    let payload = opts.raw;
    if (body !== undefined && payload === undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
    const res = await fetch(base + url, { method, headers, body: payload });
    const set = res.headers.getSetCookie?.() || [];
    for (const c of set) { const kv = c.split(";")[0]; cookie = kv.endsWith("=") ? "" : kv; }
    const ct = res.headers.get("content-type") || "";
    const data = ct.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers, setCookie: set };
  };
  return { call, get: (u, o) => call("GET", u, undefined, o), post: (u, b, o) => call("POST", u, b ?? {}, o), patch: (u, b) => call("PATCH", u, b), del: (u) => call("DELETE", u) };
}
const login = async (email, password = DEMO_PASSWORD) => { const c = client(); const r = await c.post("/api/auth/login", { email, password }); if (r.status !== 200) throw new Error(`login ${email} -> ${r.status}`); return c; };

let pass = 0, fail = 0; const failures = [];
async function t(name, fn) {
  try { await fn(); pass++; console.log("  ✓", name); }
  catch (e) { fail++; failures.push(name); console.log("  ✗", name, "\n     ", e.message); }
}
const eq = (a, b, m = "") => { if (a !== b) throw new Error(`${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const ok = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);

(async () => {
  seed();
  const server = createServer();
  await new Promise(r => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
  const anon = client();

  console.log("\nPublic API");
  await t("health check", async () => eq((await anon.get("/api/health")).data.ok, true));
  await t("categories (16)", async () => eq((await anon.get("/api/categories")).data.length, 16));
  await t("universities list", async () => ok((await anon.get("/api/universities")).data.length >= 8));
  await t("product listing paginated + images attached", async () => {
    const r = (await anon.get("/api/products?limit=5")).data; eq(r.items.length, 5); ok(r.total > 20); ok(r.items[0].images.length >= 1);
  });
  await t("search finds MacBook (p1)", async () => ok((await anon.get("/api/products?q=macbook")).data.items.some(p => p.id === "p1")));
  await t("category + price filter", async () => {
    const r = (await anon.get("/api/products?category=laptops&minPrice=30000&maxPrice=40000")).data.items;
    ok(r.length > 0 && r.every(p => p.category === "laptops" && p.price >= 30000 && p.price <= 40000));
  });
  await t("invalid numeric filters are ignored safely", async () => {
    const r = await anon.get("/api/products?listedWithinDays=abc&minPrice=bad&maxPrice=nope&limit=5");
    eq(r.status, 200); ok(r.data.items.length === 5);
  });
  await t("sort price ascending", async () => {
    const p = (await anon.get("/api/products?sort=price_asc&limit=20")).data.items.map(x => x.price);
    ok(p.every((v, i) => i === 0 || v >= p[i - 1]));
  });
  await t("verifiedOnly filter", async () => ok((await anon.get("/api/products?verifiedOnly=true&limit=60")).data.items.every(p => p.seller.verified)));
  await t("SQL-injection-style query is inert", async () => { const r = await anon.get("/api/products?q=" + encodeURIComponent("' OR 1=1 --")); eq(r.status, 200); eq(r.data.items.length, 0); });
  await t("LIKE wildcards are escaped (literal % matches only real '%' text)", async () => {
    eq((await anon.get("/api/products?q=_")).data.items.length, 0, "_ must not match any char");
    const ids = (await anon.get("/api/products?q=%25&limit=60")).data.items.map(p => p.id).sort(); eq(JSON.stringify(ids), JSON.stringify(["p1", "p4"]));
  });
  await t("sold listings hidden from browse", async () => ok(!(await anon.get("/api/products?limit=60")).data.items.some(p => p.status === "sold")));
  await t("product detail increments views", async () => {
    const a = (await anon.get("/api/products/p2")).data.product.views, b = (await anon.get("/api/products/p2")).data.product.views; eq(b, a + 1);
  });
  await t("unknown product -> 404", async () => eq((await anon.get("/api/products/nope")).status, 404));
  await t("similar products", async () => ok((await anon.get("/api/products/p1/similar")).data.items.every(p => p.category === "laptops" && p.id !== "p1")));
  await t("public profile hides email", async () => { const r = (await anon.get("/api/users/u1")).data; ok(!("email" in r.user)); ok(r.reviews.length > 0); });
  await t("security headers present", async () => { const r = await anon.get("/api/health"); eq(r.headers.get("x-content-type-options"), "nosniff"); ok(r.headers.get("content-security-policy").includes("default-src 'none'")); });

  console.log("\nAuth & sessions");
  const newbie = client();
  await t("register rejects weak password", async () => eq((await newbie.post("/api/auth/register", { name: "Test User", email: "new@test.com", password: "short" })).status, 400));
  await t("register creates account + HttpOnly session cookie", async () => {
    const r = await newbie.post("/api/auth/register", { name: "Test User", email: "new@test.com", password: "Passw0rdTest", universityId: "uni_lpu" });
    eq(r.status, 201); ok(r.setCookie[0].includes("HttpOnly")); eq(r.data.user.role, "user"); eq(r.data.user.verified, false); ok(!("password_hash" in r.data.user));
  });
  await t("register cannot self-assign admin role / verified", async () => {
    const c = client(); const r = await c.post("/api/auth/register", { name: "Sneaky", email: "sneaky@test.com", password: "Passw0rdTest", role: "admin", verified: true });
    eq(r.data.user.role, "user"); eq(r.data.user.verified, false);
  });
  await t("duplicate email -> 409", async () => eq((await client().post("/api/auth/register", { name: "Dup", email: "NEW@test.com", password: "Passw0rdTest" })).status, 409));
  await t("/auth/me returns session user", async () => eq((await newbie.get("/api/auth/me")).data.user.email, "new@test.com"));
  await t("/auth/me anonymous -> null", async () => eq((await anon.get("/api/auth/me")).data.user, null));
  await t("wrong password -> 401 (generic message)", async () => { const r = await client().post("/api/auth/login", { email: "new@test.com", password: "wrongpass1" }); eq(r.status, 401); eq(r.data.error, "Invalid email or password"); });
  await t("unknown email -> same 401", async () => eq((await client().post("/api/auth/login", { email: "ghost@test.com", password: "wrongpass1" })).data.error, "Invalid email or password"));
  await t("PATCH /users/me ignores role/verified", async () => {
    const r = await newbie.patch("/api/users/me", { name: "Renamed User", role: "admin", verified: true, rating: 5 });
    eq(r.data.user.name, "Renamed User"); eq(r.data.user.role, "user"); eq(r.data.user.verified, false); eq(r.data.user.rating, 0);
  });
  await t("password reset flow (token single-use, old sessions revoked)", async () => {
    const logs = []; const orig = console.log; console.log = (...a) => logs.push(a.join(" "));
    const r = await anon.post("/api/auth/forgot-password", { email: "new@test.com" }); console.log = orig; eq(r.status, 202);
    const token = (logs.find(l => l.includes("password reset token")) || "").split(": ").pop(); ok(token.length === 64, "token logged in dev");
    eq((await anon.post("/api/auth/reset-password", { token, password: "NewPassw0rd1" })).status, 200);
    eq((await anon.post("/api/auth/reset-password", { token, password: "AnotherPass1" })).status, 400);
    eq((await newbie.get("/api/auth/me")).data.user, null, "old session revoked");
    await newbie.post("/api/auth/login", { email: "new@test.com", password: "NewPassw0rd1" });
  });
  await t("forgot-password doesn't reveal unknown emails", async () => eq((await anon.post("/api/auth/forgot-password", { email: "nobody@test.com" })).status, 202));
  await t("logout invalidates session", async () => { const c = await login("rohan@lpu.in"); await c.post("/api/auth/logout"); eq((await c.get("/api/auth/me")).data.user, null); });
  await t("CSRF: cross-origin POST blocked", async () => eq((await newbie.post("/api/wishlist/p1", {}, { origin: "https://evil.example" })).status, 403));
  await t("protected route anonymous -> 401", async () => eq((await anon.get("/api/me/wishlist")).status, 401));

  console.log("\nListings (ownership & validation)");
  let myProduct;
  await t("upload validates magic bytes", async () => {
    const good = await newbie.post("/api/uploads", undefined, { raw: PNG, headers: { "Content-Type": "image/png" } });
    eq(good.status, 201); ok(/^\/uploads\/[a-f0-9]{32}\.png$/.test(good.data.url));
    const img = await anon.get(good.data.url); eq(img.status, 200); eq(img.headers.get("content-type"), "image/png");
    const evil = await newbie.post("/api/uploads", undefined, { raw: Buffer.from("<script>alert(1)</script> not an image at all"), headers: { "Content-Type": "image/png" } });
    eq(evil.status, 400);
    eq((await newbie.post("/api/uploads", undefined, { raw: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(30)]) })).status, 400, "PDF not allowed publicly");
  });
  await t("upload too large -> 413", async () => eq((await newbie.post("/api/uploads", undefined, { raw: Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]) })).status, 413));
  await t("create listing", async () => {
    const up = (await newbie.post("/api/uploads", undefined, { raw: PNG })).data.url;
    const r = await newbie.post("/api/products", { title: "Test <b>Desk</b> Lamp", description: "A nice LED desk lamp for studying.", category: "electronics", price: 500, originalPrice: 900, condition: "good", location: "Phagwara, Punjab", images: [up] });
    eq(r.status, 201); myProduct = r.data.product; eq(myProduct.sellerId.length > 10, true); eq(myProduct.title, "Test <b>Desk</b> Lamp", "stored as plain text (React escapes on render)");
  });
  await t("validation: negative price / bad category / javascript: image", async () => {
    const base = { title: "Valid title", description: "Valid description text.", category: "books", price: 10, condition: "good", location: "Somewhere", images: ["https://images.unsplash.com/x"] };
    eq((await newbie.post("/api/products", { ...base, price: -5 })).status, 400);
    eq((await newbie.post("/api/products", { ...base, category: "nonexistent" })).status, 400);
    eq((await newbie.post("/api/products", { ...base, images: ["javascript:alert(1)"] })).status, 400);
    eq((await newbie.post("/api/products", { ...base, originalPrice: 1 })).status, 400, "original < price");
  });
  await t("draft listings are not public", async () => {
    const d = (await newbie.post("/api/products", { title: "Draft thing", description: "Not yet published.", category: "other", price: 5, condition: "new", location: "Here", images: ["https://images.unsplash.com/x"], status: "draft" })).data.product;
    eq((await anon.get("/api/products/" + d.id)).status, 404); eq((await newbie.get("/api/products/" + d.id)).status, 200);
  });
  await t("other user cannot edit/delete my listing", async () => {
    const rohan = await login("rohan@lpu.in");
    eq((await rohan.patch("/api/products/" + myProduct.id, { price: 1 })).status, 403); eq((await rohan.del("/api/products/" + myProduct.id)).status, 403);
  });
  await t("owner can edit; anonymous cannot", async () => {
    eq((await newbie.patch("/api/products/" + myProduct.id, { price: 450 })).data.product.price, 450);
    const cleared = await newbie.patch("/api/products/" + myProduct.id, { price: 1200, originalPrice: null });
    eq(cleared.status, 200); eq(cleared.data.product.price, 1200); eq(cleared.data.product.originalPrice, undefined);
    eq((await anon.patch("/api/products/" + myProduct.id, { price: 1 })).status, 401);
  });

  console.log("\nWishlist, chat, safety");
  const simran = await login("simran@gmail.com"), ananya = await login("ananya@lpu.in"), rohan = await login("rohan@lpu.in");
  await t("wishlist add/list/remove with price-drop flag", async () => {
    eq((await simran.post("/api/wishlist/p2")).status, 201);
    db.run("UPDATE products SET price=400 WHERE id='p2'");
    const it = (await simran.get("/api/me/wishlist")).data.items.find(p => p.id === "p2"); ok(it.priceDropped, "price dropped"); eq(it.priceAtAdd, 450);
    await simran.del("/api/wishlist/p2"); ok(!(await simran.get("/api/me/wishlist")).data.items.some(p => p.id === "p2"));
  });
  let convId;
  await t("start conversation + send message + read state", async () => {
    const c = await simran.post("/api/conversations", { productId: "p1" }); eq(c.status, 201); convId = c.data.conversationId;
    eq((await simran.post(`/api/conversations/${convId}/messages`, { message: "Is this laptop still available?" })).status, 201);
    const list = (await ananya.get("/api/conversations")).data.items.find(x => x.id === convId); eq(list.unread, 1);
    const msgs = (await ananya.get(`/api/conversations/${convId}/messages`)).data.items; eq(msgs.length, 1);
    eq((await ananya.get("/api/conversations")).data.items.find(x => x.id === convId).unread, 0);
  });
  await t("non-participant cannot read conversation", async () => eq((await rohan.get(`/api/conversations/${convId}/messages`)).status, 404));
  await t("cannot message yourself", async () => eq((await ananya.post("/api/conversations", { productId: "p1" })).status, 400));
  await t("report listing & validation", async () => {
    eq((await simran.post("/api/reports", { targetType: "listing", targetId: "p2", reason: "spam", description: "Looks like a duplicate post." })).status, 201);
    eq((await simran.post("/api/reports", { targetType: "listing", targetId: "p2", reason: "bogus", description: "Looks like a duplicate post." })).status, 400);
  });
  await t("block user prevents messaging", async () => {
    eq((await ananya.post("/api/blocks/u3")).status, 201);
    eq((await simran.post(`/api/conversations/${convId}/messages`, { message: "hello?" })).status, 403);
    await ananya.del("/api/blocks/u3");
  });

  console.log("\nOffers → transaction → reviews");
  let offerId, txId;
  await t("make offer (must be <= price, once per item)", async () => {
    eq((await simran.post("/api/offers", { productId: "p1", amount: 99999 })).status, 400);
    const r = await simran.post("/api/offers", { productId: "p1", amount: 44000 }); eq(r.status, 201); offerId = r.data.id;
    eq((await simran.post("/api/offers", { productId: "p1", amount: 45000 })).status, 409);
  });
  await t("seller got notification", async () => ok((await ananya.get("/api/me/notifications")).data.items.some(n => n.type === "offer_received")));
  await t("buyer cannot accept own pending offer; stranger cannot see it", async () => {
    eq((await simran.post(`/api/offers/${offerId}/respond`, { action: "accept" })).status, 409);
    eq((await rohan.post(`/api/offers/${offerId}/respond`, { action: "accept" })).status, 404);
  });
  await t("seller counters; buyer accepts -> reserved + pending transaction", async () => {
    eq((await ananya.post(`/api/offers/${offerId}/respond`, { action: "counter", amount: 46000 })).data.status, "countered");
    const r = (await simran.post(`/api/offers/${offerId}/respond`, { action: "accept" })).data; eq(r.status, "accepted"); eq(r.amount, 46000); txId = r.transactionId;
    eq((await anon.get("/api/products/p1")).data.product.status, "reserved");
  });
  await t("reserved item can't be bought by someone else", async () => eq((await rohan.post("/api/transactions", { productId: "p1" })).status, 404));
  await t("review blocked before completion", async () => eq((await simran.post("/api/reviews", { transactionId: txId, rating: 5, comment: "Great seller!" })).status, 403));
  await t("only seller can complete; item becomes sold", async () => {
    eq((await simran.post(`/api/transactions/${txId}/complete`)).status, 404);
    eq((await ananya.post(`/api/transactions/${txId}/complete`)).data.status, "completed");
    eq((await anon.get("/api/products/p1")).data.product.status, "sold");
  });
  await t("both sides review once; ratings recomputed", async () => {
    const before = (await anon.get("/api/users/u1")).data.user;
    eq((await simran.post("/api/reviews", { transactionId: txId, rating: 5, comment: "Great seller, smooth deal!" })).status, 201);
    eq((await simran.post("/api/reviews", { transactionId: txId, rating: 1, comment: "Trying to review twice" })).status, 409);
    eq((await ananya.post("/api/reviews", { transactionId: txId, rating: 4, comment: "Good buyer." })).status, 201);
    eq((await rohan.post("/api/reviews", { transactionId: txId, rating: 1, comment: "I wasn't part of this" })).status, 404);
    const after = (await anon.get("/api/users/u1")).data.user; eq(after.ratingCount, before.ratingCount + 1);
    const avg = db.get("SELECT ROUND(AVG(rating),1) a FROM reviews WHERE reviewed_user_id='u1'").a; eq(after.rating, avg);
  });
  await t("direct buy + cancel restores availability", async () => {
    const r = await simran.post("/api/transactions", { productId: "p7" }); eq(r.status, 201);
    eq((await ananya.patch("/api/products/p7", { status: "active" })).status, 409, "cannot unreserve via PATCH");
    eq((await simran.post(`/api/transactions/${r.data.transactionId}/cancel`)).data.status, "cancelled");
    eq((await anon.get("/api/products/p7")).data.product.status, "active");
  });
  await t("offers blocked on unapproved listings", async () => {
    db.run("UPDATE products SET moderation_status='rejected' WHERE id=?", myProduct.id);
    eq((await simran.post("/api/offers", { productId: myProduct.id, amount: 500 })).status, 404);
    db.run("UPDATE products SET moderation_status='approved' WHERE id=?", myProduct.id);
  });
  await t("my purchases / sales lists", async () => {
    ok((await simran.get("/api/me/purchases")).data.items.some(x => x.id === txId)); ok((await ananya.get("/api/me/sales")).data.items.some(x => x.id === txId));
  });

  console.log("\nStudent verification");
  let vrId;
  await t("submit verification with private document", async () => {
    const doc = (await newbie.post("/api/uploads?private=1", undefined, { raw: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(40, 2)]) })).data;
    ok(doc.path.startsWith("private/"));
    const r = await newbie.post("/api/verification", { universityId: "uni_lpu", universityEmail: "newstudent@lpu.in", studentIdNumber: "LPU2299999999", documentPath: doc.path });
    eq(r.status, 201); eq(r.data.emailDomainMatch, true); vrId = r.data.id;
    eq((await newbie.post("/api/verification", { universityId: "uni_lpu", universityEmail: "newstudent@lpu.in", studentIdNumber: "LPU2299999999" })).status, 409, "no duplicate pending");
    eq((await newbie.get("/api/auth/me")).data.user.verificationStatus, "pending");
  });
  await t("documents are not publicly reachable", async () => {
    const path_ = db.get("SELECT document_path p FROM verification_requests WHERE id=?", vrId).p;
    eq((await anon.get("/uploads/" + path_.split("/")[1])).status, 404); eq((await anon.get(`/api/verification/${vrId}/document`)).status, 401);
    eq((await rohan.get(`/api/verification/${vrId}/document`)).status, 404, "other user");
    eq((await newbie.get(`/api/verification/${vrId}/document`)).status, 200, "owner");
  });
  const admin = await login("admin@uniloop.app", ADMIN_PASSWORD);
  await t("non-admin blocked from admin API", async () => { eq((await newbie.get("/api/admin/verifications")).status, 403); eq((await anon.get("/api/admin/stats")).status, 401); });
  await t("admin sees pending request + can read document", async () => {
    ok((await admin.get("/api/admin/verifications")).data.items.some(x => x.id === vrId)); eq((await admin.get(`/api/verification/${vrId}/document`)).status, 200);
  });
  await t("admin approves -> verified badge + notification", async () => {
    eq((await admin.post(`/api/admin/verifications/${vrId}/decide`, { decision: "approve" })).data.status, "verified");
    eq((await newbie.get("/api/auth/me")).data.user.verified, true);
    ok((await newbie.get("/api/me/notifications")).data.items.some(n => n.type === "verification_approved"));
    eq((await admin.post(`/api/admin/verifications/${vrId}/decide`, { decision: "reject", comment: "x" })).status, 409, "already decided");
  });

  console.log("\nAdmin");
  await t("stats & analytics", async () => { const s = (await admin.get("/api/admin/stats")).data; ok(s.totalUsers > 40 && s.activeListings > 20); eq(s.revenue, 0, "no fake revenue"); ok((await admin.get("/api/admin/analytics")).data.categories.length > 3); });
  await t("moderate: reject hides listing; feature toggles", async () => {
    eq((await admin.post(`/api/admin/products/${myProduct.id}/moderate`, { action: "reject" })).status, 200);
    eq((await anon.get("/api/products/" + myProduct.id)).status, 404);
    await admin.post(`/api/admin/products/${myProduct.id}/moderate`, { action: "approve" });
    await admin.post(`/api/admin/products/${myProduct.id}/moderate`, { action: "feature" });
    ok((await anon.get("/api/products?featured=true&limit=60")).data.items.some(p => p.id === myProduct.id));
  });
  await t("reports queue + resolve", async () => {
    const rep = (await admin.get("/api/admin/reports?status=open")).data.items; ok(rep.length > 0);
    eq((await admin.post(`/api/admin/reports/${rep[0].id}/resolve`, { status: "resolved" })).data.status, "resolved");
  });
  await t("ban user: login refused, session killed, listings hidden", async () => {
    const victim = await login("rohan@lpu.in"); eq((await admin.post("/api/admin/users/u2/ban", { banned: true })).data.banned, true);
    eq((await victim.get("/api/auth/me")).data.user, null);
    eq((await client().post("/api/auth/login", { email: "rohan@lpu.in", password: DEMO_PASSWORD })).status, 403);
    eq((await anon.get("/api/products/p5")).status, 404);
    await admin.post("/api/admin/users/u2/ban", { banned: false });
  });
  await t("admins cannot be banned", async () => eq((await admin.post("/api/admin/users/admin1/ban", { banned: true })).status, 403));
  await t("category management", async () => {
    eq((await admin.post("/api/admin/categories", { name: "Music Gear" })).data.slug, "music-gear");
    ok((await anon.get("/api/categories")).data.some(c => c.slug === "music-gear"));
    await admin.patch("/api/admin/categories/music-gear", { active: false }); ok(!(await anon.get("/api/categories")).data.some(c => c.slug === "music-gear"));
  });
  await t("advertisements public + admin CRUD", async () => {
    ok((await anon.get("/api/advertisements")).data.items.length >= 3);
    const ad = await admin.post("/api/admin/ads", { title: "Test ad", image: "https://images.unsplash.com/x", destination: "/explore", startDate: new Date().toISOString(), endDate: new Date(Date.now() + 864e5).toISOString() });
    eq(ad.status, 201); eq((await admin.del("/api/admin/ads/" + ad.data.id)).status, 200);
    eq((await admin.post("/api/admin/ads", { title: "Bad", image: "https://x.co/i.png", destination: "javascript:alert(1)", startDate: "a", endDate: "b" })).status, 400);
  });

  console.log("\nPayments (no faked success)");
  await t("plans exposed with correct prices", async () => { const p = (await anon.get("/api/payments/plans")).data; eq(p.plans.boost.amount, 29); eq(p.plans.featured.amount, 49); eq(p.plans.seller_pro.amount, 99); eq(p.configured, false); });
  await t("order creation refuses without Razorpay credentials", async () => { const r = await ananya.post("/api/payments/orders", { kind: "boost", productId: "p4" }); eq(r.status, 503); eq(r.data.details.code, "PAYMENTS_NOT_CONFIGURED"); });
  const sign = (body) => crypto.createHmac("sha256", "whsec_test").update(body).digest("hex");
  const hook = (payload, sig) => { const raw = JSON.stringify(payload); return anon.post("/api/payments/webhook", undefined, { raw, headers: { "x-razorpay-signature": sig ?? sign(raw), "Content-Type": "application/json" } }); };
  await t("webhook rejects bad signature", async () => eq((await hook({ event: "payment.captured" }, "deadbeef")).status, 400));
  await t("webhook applies boost once, only for matching amount", async () => {
    db.run("INSERT INTO transactions (id,kind,buyer_id,product_id,amount,status,payment_status,razorpay_order_id,created_at) VALUES ('tx_b','boost','u1','p4',29,'pending','unpaid','order_B',?)", new Date().toISOString());
    const evt = (amount) => ({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1", order_id: "order_B", amount } } } });
    await hook(evt(100)); eq(db.get("SELECT boost b FROM products WHERE id='p4'").b, 0, "wrong amount ignored");
    eq((await hook(evt(2900))).status, 200); const first = db.get("SELECT boost b, boost_expires_at e FROM products WHERE id='p4'"); eq(first.b, 1);
    await hook(evt(2900)); eq(db.get("SELECT boost_expires_at e FROM products WHERE id='p4'").e, first.e, "replay is idempotent");
    eq(db.get("SELECT payment_status s FROM transactions WHERE id='tx_b'").s, "paid");
    eq((await admin.get("/api/admin/stats")).data.revenue, 29);
  });
  await t("client-side verify requires valid HMAC", async () => {
    db.run("INSERT INTO transactions (id,kind,buyer_id,product_id,amount,status,payment_status,razorpay_order_id,created_at) VALUES ('tx_f','featured','u1','p4',49,'pending','unpaid','order_F',?)", new Date().toISOString());
    eq((await ananya.post("/api/payments/verify", { razorpay_order_id: "order_F", razorpay_payment_id: "pay_2", razorpay_signature: "forged" })).status, 400);
    const good = crypto.createHmac("sha256", "keysecret_test").update("order_F|pay_2").digest("hex");
    eq((await ananya.post("/api/payments/verify", { razorpay_order_id: "order_F", razorpay_payment_id: "pay_2", razorpay_signature: good })).data.applied, true);
    eq(db.get("SELECT featured f FROM products WHERE id='p4'").f, 1);
  });

  console.log("\nRate limiting");
  await t("login brute-force is throttled (429)", async () => {
    config.rateLimitDisabled = false; let last = 0;
    for (let i = 0; i < 14; i++) last = (await client().post("/api/auth/login", { email: "ananya@lpu.in", password: "wrongpass1" })).status;
    config.rateLimitDisabled = true; eq(last, 429);
  });

  server.close();
  db.raw.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail) { console.log("Failed:", failures.join("; ")); process.exit(1); }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });

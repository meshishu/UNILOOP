const crypto = require("node:crypto");
const db = require("../lib/db");
const config = require("../config");
const { HttpError, bad, readRaw } = require("../lib/http");
const v = require("../lib/validate");
const sec = require("../lib/security");
const notify = require("../lib/notify");

const addDays = (from, days) => {
  const base = from && new Date(from) > new Date() ? new Date(from) : new Date();
  return new Date(base.getTime() + days * 864e5).toISOString();
};
const safeEqualHex = (a, b) => {
  const x = Buffer.from(String(a), "utf8"), y = Buffer.from(String(b), "utf8");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Idempotent: only the first confirmed payment for an order applies its effect.
function applyPayment(tx, paymentId) {
  return db.tx(() => {
    const cur = db.get("SELECT * FROM transactions WHERE id=?", tx.id);
    if (cur.payment_status === "paid") return false;
    db.run("UPDATE transactions SET payment_status='paid', status='completed', razorpay_payment_id=?, completed_at=? WHERE id=?", paymentId, sec.now(), tx.id);
    const plan = config.plans[cur.kind];
    if (cur.kind === "boost") {
      const p = db.get("SELECT boost_expires_at FROM products WHERE id=?", cur.product_id);
      db.run("UPDATE products SET boost=1, boost_expires_at=? WHERE id=?", addDays(p?.boost_expires_at, plan.days), cur.product_id);
    } else if (cur.kind === "featured") {
      const p = db.get("SELECT featured_until FROM products WHERE id=?", cur.product_id);
      db.run("UPDATE products SET featured=1, featured_until=? WHERE id=?", addDays(p?.featured_until, plan.days), cur.product_id);
    } else if (cur.kind === "seller_pro") {
      const u = db.get("SELECT seller_pro_until FROM users WHERE id=?", cur.buyer_id);
      db.run("UPDATE users SET seller_pro_until=? WHERE id=?", addDays(u?.seller_pro_until, plan.days), cur.buyer_id);
    }
    return true;
  });
}

module.exports = [
  ["GET", "/payments/plans", () => ({ plans: config.plans, configured: !!(config.razorpay.keyId && config.razorpay.keySecret) })],

  // Creates a Razorpay order SERVER-SIDE using the secret key. Without real
  // credentials this refuses rather than faking a successful payment.
  ["POST", "/payments/orders", async ({ user, body }) => {
    const { keyId, keySecret } = config.razorpay;
    if (!keyId || !keySecret) throw new HttpError(503, "Payments are not configured on this server", { code: "PAYMENTS_NOT_CONFIGURED" });
    const kind = v.oneOf(body.kind, "kind", Object.keys(config.plans));
    let productId = null;
    if (kind !== "seller_pro") {
      productId = v.str(body.productId, "productId", { max: 60 });
      const p = db.get("SELECT seller_id,status FROM products WHERE id=?", productId);
      if (!p || p.seller_id !== user.id) throw new HttpError(404, "Listing not found");
      if (p.status !== "active") throw bad("Only active listings can be promoted");
    }
    const plan = config.plans[kind];
    const txId = sec.uid();
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64") },
      body: JSON.stringify({ amount: plan.amount * 100, currency: "INR", receipt: txId.slice(0, 40), notes: { kind, productId: productId || "", userId: user.id } }),
    });
    if (!res.ok) throw new HttpError(502, "Payment provider rejected the order request");
    const order = await res.json();
    db.run(`INSERT INTO transactions (id,kind,buyer_id,seller_id,product_id,amount,status,payment_status,razorpay_order_id,created_at)
            VALUES (?,?,?,NULL,?,?,'pending','unpaid',?,?)`, txId, kind, user.id, productId, plan.amount, order.id, sec.now());
    return { status: 201, data: { transactionId: txId, orderId: order.id, amount: order.amount, currency: "INR", keyId } };
  }, { auth: true, rate: "write" }],

  // Checkout success callback from the browser: verified with HMAC, never trusted as-is.
  ["POST", "/payments/verify", ({ user, body }) => {
    if (!config.razorpay.keySecret) throw new HttpError(503, "Payments are not configured on this server");
    const orderId = v.str(body.razorpay_order_id, "razorpay_order_id", { max: 64 });
    const paymentId = v.str(body.razorpay_payment_id, "razorpay_payment_id", { max: 64 });
    const signature = v.str(body.razorpay_signature, "razorpay_signature", { max: 128 });
    const expected = crypto.createHmac("sha256", config.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest("hex");
    if (!safeEqualHex(expected, signature)) throw new HttpError(400, "Payment signature is invalid");
    const tx = db.get("SELECT * FROM transactions WHERE razorpay_order_id=? AND buyer_id=?", orderId, user.id);
    if (!tx) throw new HttpError(404, "Order not found");
    const applied = applyPayment(tx, paymentId);
    if (applied) notify(user.id, "payment", "Payment confirmed", `Your ${config.plans[tx.kind].label} purchase is active.`, "/profile");
    return { ok: true, applied };
  }, { auth: true }],

  // Source of truth for payment success. Raw body is required for the signature.
  ["POST", "/payments/webhook", async ({ req, headers }) => {
    const secret = config.razorpay.webhookSecret;
    if (!secret) throw new HttpError(503, "Webhook secret is not configured");
    const raw = await readRaw(req, 1_000_000);
    const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
    if (!safeEqualHex(expected, headers["x-razorpay-signature"] || "")) throw new HttpError(400, "Invalid webhook signature");
    let event; try { event = JSON.parse(raw.toString("utf8")); } catch { throw bad("Invalid payload"); }
    if (["payment.captured", "order.paid"].includes(event.event)) {
      const pay = event.payload?.payment?.entity;
      const tx = pay && db.get("SELECT * FROM transactions WHERE razorpay_order_id=?", pay.order_id);
      if (tx && pay.amount === Math.round(tx.amount * 100) && applyPayment(tx, pay.id))
        notify(tx.buyer_id, "payment", "Payment confirmed", `Your ${config.plans[tx.kind].label} purchase is active.`, "/profile");
    }
    return { received: true };
  }, { rawBody: true }],
];

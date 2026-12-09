const db = require("../lib/db");
const { HttpError, bad } = require("../lib/http");
const v = require("../lib/validate");
const sec = require("../lib/security");
const notify = require("../lib/notify");
const { PRODUCT_SELECT, attachImages } = require("../lib/serialize");

const OFFER_TTL_MS = 48 * 3600e3;
const isBlocked = (a, b) => !!db.get("SELECT 1 FROM blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)", a, b, b, a);
const expireOffers = () => db.run(
  "UPDATE offers SET status='expired', updated_at=? WHERE status IN ('pending','countered') AND updated_at < ?",
  sec.now(), new Date(Date.now() - OFFER_TTL_MS).toISOString());

function openSale(product, buyerId, amount) {
  return db.tx(() => {
    const fresh = db.get("SELECT p.status, p.moderation_status, u.banned FROM products p JOIN users u ON u.id=p.seller_id WHERE p.id=?", product.id);
    if (!fresh || fresh.status !== "active" || fresh.moderation_status !== "approved" || fresh.banned) {
      throw new HttpError(409, "This item is no longer available");
    }
    db.run("UPDATE products SET status='reserved', updated_at=? WHERE id=?", sec.now(), product.id);
    const id = sec.uid();
    db.run(`INSERT INTO transactions (id,kind,buyer_id,seller_id,product_id,amount,status,payment_status,created_at)
            VALUES (?,'sale',?,?,?,?,'pending','unpaid',?)`, id, buyerId, product.seller_id, product.id, amount, sec.now());
    return id;
  });
}

function recomputeRating(userId) {
  const r = db.get("SELECT COUNT(*) c, AVG(rating) a FROM reviews WHERE reviewed_user_id=?", userId);
  db.run("UPDATE users SET rating=?, rating_count=? WHERE id=?", r.c ? Math.round(r.a * 10) / 10 : 0, r.c, userId);
}

const REASONS = ["fraud", "fake-product", "spam", "harassment", "prohibited-item", "wrong-info", "other"];

module.exports = [
  // ---------- Wishlist ----------
  ["GET", "/me/wishlist", ({ user }) => {
    const rows = db.all(`${PRODUCT_SELECT} JOIN wishlists w ON w.product_id=p.id WHERE w.user_id=? AND p.status<>'removed' ORDER BY w.created_at DESC`, user.id);
    const prices = Object.fromEntries(db.all("SELECT product_id,price_at_add FROM wishlists WHERE user_id=?", user.id).map(r => [r.product_id, r.price_at_add]));
    return { items: attachImages(rows).map(p => ({ ...p, priceAtAdd: prices[p.id], priceDropped: prices[p.id] > p.price, unavailable: p.status !== "active" })) };
  }, { auth: true }],
  ["POST", "/wishlist/:productId", ({ user, params }) => {
    const p = db.get("SELECT p.id,p.price FROM products p JOIN users u ON u.id=p.seller_id WHERE p.id=? AND p.status IN ('active','reserved') AND p.moderation_status='approved' AND u.banned=0", params.productId);
    if (!p) throw new HttpError(404, "Listing not found");
    db.run("INSERT OR IGNORE INTO wishlists (user_id,product_id,price_at_add,created_at) VALUES (?,?,?,?)", user.id, p.id, p.price, sec.now());
    return { status: 201, data: { ok: true } };
  }, { auth: true }],
  ["DELETE", "/wishlist/:productId", ({ user, params }) => {
    db.run("DELETE FROM wishlists WHERE user_id=? AND product_id=?", user.id, params.productId);
    return { ok: true };
  }, { auth: true }],

  // ---------- Chat ----------
  ["POST", "/conversations", ({ user, body }) => {
    const p = db.get("SELECT p.id,p.seller_id,p.title FROM products p JOIN users u ON u.id=p.seller_id WHERE p.id=? AND p.status IN ('active','reserved','sold') AND p.moderation_status='approved' AND u.banned=0", v.str(body.productId, "productId", { max: 60 }));
    if (!p) throw new HttpError(404, "Listing not found");
    if (p.seller_id === user.id) throw bad("You cannot message yourself about your own listing");
    if (isBlocked(user.id, p.seller_id)) throw new HttpError(403, "You cannot message this user");
    let c = db.get("SELECT id FROM conversations WHERE buyer_id=? AND seller_id=? AND product_id=?", user.id, p.seller_id, p.id);
    if (!c) {
      c = { id: sec.uid() };
      db.run("INSERT INTO conversations (id,buyer_id,seller_id,product_id,last_message_at) VALUES (?,?,?,?,?)", c.id, user.id, p.seller_id, p.id, sec.now());
    }
    return { status: 201, data: { conversationId: c.id } };
  }, { auth: true }],

  ["GET", "/conversations", ({ user }) => ({
    items: db.all(`
      SELECT c.id, c.product_id AS productId, c.last_message AS lastMessage, c.last_message_at AS lastMessageAt,
             p.title AS productTitle, o.id AS otherId, o.name AS otherName, o.photo_url AS otherPhoto, o.verified AS otherVerified,
             (SELECT COUNT(*) FROM messages m WHERE m.conversation_id=c.id AND m.sender_id<>? AND m.read=0) AS unread
      FROM conversations c
      JOIN users o ON o.id = CASE WHEN c.buyer_id=? THEN c.seller_id ELSE c.buyer_id END
      LEFT JOIN products p ON p.id=c.product_id
      WHERE c.buyer_id=? OR c.seller_id=? ORDER BY c.last_message_at DESC`, user.id, user.id, user.id, user.id),
  }), { auth: true }],

  ["GET", "/conversations/:id/messages", ({ user, params }) => {
    const c = db.get("SELECT * FROM conversations WHERE id=? AND (buyer_id=? OR seller_id=?)", params.id, user.id, user.id);
    if (!c) throw new HttpError(404, "Conversation not found");
    db.run("UPDATE messages SET read=1 WHERE conversation_id=? AND sender_id<>?", c.id, user.id);
    return { items: db.all("SELECT id,sender_id AS senderId,body AS message,read,created_at AS createdAt FROM messages WHERE conversation_id=? ORDER BY created_at LIMIT 500", c.id) };
  }, { auth: true }],

  ["POST", "/conversations/:id/messages", ({ user, params, body }) => {
    const c = db.get("SELECT * FROM conversations WHERE id=? AND (buyer_id=? OR seller_id=?)", params.id, user.id, user.id);
    if (!c) throw new HttpError(404, "Conversation not found");
    const other = c.buyer_id === user.id ? c.seller_id : c.buyer_id;
    if (isBlocked(user.id, other)) throw new HttpError(403, "You cannot message this user");
    const text = v.str(body.message, "message", { max: 2000 });
    const id = sec.uid(), t = sec.now();
    db.tx(() => {
      db.run("INSERT INTO messages (id,conversation_id,sender_id,body,read,created_at) VALUES (?,?,?,?,0,?)", id, c.id, user.id, text, t);
      db.run("UPDATE conversations SET last_message=?, last_message_at=? WHERE id=?", text.slice(0, 120), t, c.id);
    });
    notify(other, "message", "New message", `${user.name}: ${text.slice(0, 80)}`, "/messages");
    return { status: 201, data: { id, createdAt: t } };
  }, { auth: true, rate: "write" }],

  // ---------- Offers ----------
  ["GET", "/me/offers", ({ user }) => {
    expireOffers();
    return { items: db.all(`
      SELECT o.id, o.product_id AS productId, o.buyer_id AS buyerId, o.seller_id AS sellerId, o.amount,
             o.counter_amount AS counterAmount, o.status, o.created_at AS createdAt,
             p.title AS productTitle, p.price AS listedPrice,
             (SELECT url FROM product_images i WHERE i.product_id=p.id ORDER BY position LIMIT 1) AS productImage,
             b.name AS buyerName, s.name AS sellerName
      FROM offers o JOIN products p ON p.id=o.product_id JOIN users b ON b.id=o.buyer_id JOIN users s ON s.id=o.seller_id
      WHERE o.buyer_id=? OR o.seller_id=? ORDER BY o.created_at DESC`, user.id, user.id) };
  }, { auth: true }],

  ["POST", "/offers", ({ user, body }) => {
    expireOffers();
    const p = db.get("SELECT p.*, u.banned FROM products p JOIN users u ON u.id=p.seller_id WHERE p.id=?", v.str(body.productId, "productId", { max: 60 }));
    if (!p || p.status !== "active" || p.moderation_status !== "approved" || p.banned) throw new HttpError(404, "Listing is not available");
    if (p.seller_id === user.id) throw bad("You cannot make an offer on your own listing");
    if (!p.negotiable) throw bad("This seller isn't accepting offers on this item");
    if (isBlocked(user.id, p.seller_id)) throw new HttpError(403, "You cannot make an offer to this user");
    const amount = v.num(body.amount, "amount", { min: 1, max: p.price });
    if (db.get("SELECT 1 FROM offers WHERE product_id=? AND buyer_id=? AND status IN ('pending','countered')", p.id, user.id))
      throw new HttpError(409, "You already have an open offer on this item");
    const id = sec.uid(), t = sec.now();
    db.run("INSERT INTO offers (id,product_id,buyer_id,seller_id,amount,status,created_at,updated_at) VALUES (?,?,?,?,?,'pending',?,?)", id, p.id, user.id, p.seller_id, amount, t, t);
    notify(p.seller_id, "offer_received", "New offer received", `${user.name} offered ₹${amount.toLocaleString("en-IN")} on "${p.title}".`, "/offers");
    return { status: 201, data: { id, status: "pending" } };
  }, { auth: true, rate: "write" }],

  ["POST", "/offers/:id/respond", ({ user, params, body }) => {
    expireOffers();
    const o = db.get("SELECT * FROM offers WHERE id=?", params.id);
    if (!o || (o.buyer_id !== user.id && o.seller_id !== user.id)) throw new HttpError(404, "Offer not found");
    const action = v.oneOf(body.action, "action", ["accept", "reject", "counter"]);
    const p = db.get("SELECT * FROM products WHERE id=?", o.product_id);
    const sellerTurn = o.status === "pending" && o.seller_id === user.id;
    const buyerTurn = o.status === "countered" && o.buyer_id === user.id;
    if (!sellerTurn && !buyerTurn) throw new HttpError(409, "This offer can't be responded to by you right now");
    if (action === "counter" && !sellerTurn) throw bad("Only the seller can counter an offer");
    const other = user.id === o.seller_id ? o.buyer_id : o.seller_id;
    const t = sec.now();

    if (action === "reject") {
      db.run("UPDATE offers SET status='rejected', updated_at=? WHERE id=?", t, o.id);
      notify(other, "offer_rejected", "Offer declined", `Your offer on "${p.title}" was declined.`, "/offers");
      return { status: "rejected" };
    }
    if (action === "counter") {
      const counter = v.num(body.amount, "amount", { min: o.amount, max: p.price });
      db.run("UPDATE offers SET status='countered', counter_amount=?, updated_at=? WHERE id=?", counter, t, o.id);
      notify(other, "offer_countered", "Counter offer", `The seller countered with ₹${counter.toLocaleString("en-IN")} on "${p.title}".`, "/offers");
      return { status: "countered", counterAmount: counter };
    }
    // accept
    const finalAmount = buyerTurn ? o.counter_amount : o.amount;
    const txId = db.tx(() => {
      const id = openSale(p, o.buyer_id, finalAmount);
      db.run("UPDATE offers SET status='accepted', updated_at=? WHERE id=?", t, o.id);
      db.run("UPDATE offers SET status='expired', updated_at=? WHERE product_id=? AND id<>? AND status IN ('pending','countered')", t, p.id, o.id);
      return id;
    });
    notify(other, "offer_accepted", "Offer accepted", `The offer on "${p.title}" was accepted at ₹${finalAmount.toLocaleString("en-IN")}.`, "/purchases");
    return { status: "accepted", transactionId: txId, amount: finalAmount };
  }, { auth: true, rate: "write" }],

  // ---------- Transactions ----------
  ["POST", "/transactions", ({ user, body }) => {
    const p = db.get("SELECT p.*, u.banned FROM products p JOIN users u ON u.id=p.seller_id WHERE p.id=?", v.str(body.productId, "productId", { max: 60 }));
    if (!p || p.status !== "active" || p.moderation_status !== "approved" || p.banned) throw new HttpError(404, "Listing is not available");
    if (p.seller_id === user.id) throw bad("You cannot buy your own listing");
    if (isBlocked(user.id, p.seller_id)) throw new HttpError(403, "You cannot transact with this user");
    const id = openSale(p, user.id, p.price);
    notify(p.seller_id, "product_reserved", "Item reserved", `${user.name} reserved "${p.title}".`, "/sales");
    return { status: 201, data: { transactionId: id, status: "pending" } };
  }, { auth: true, rate: "write" }],

  ["POST", "/transactions/:id/complete", ({ user, params }) => {
    const t = db.get("SELECT * FROM transactions WHERE id=? AND kind='sale'", params.id);
    if (!t || t.seller_id !== user.id) throw new HttpError(404, "Transaction not found");
    if (t.status !== "pending") throw new HttpError(409, "Transaction is not pending");
    db.tx(() => {
      db.run("UPDATE transactions SET status='completed', completed_at=? WHERE id=?", sec.now(), t.id);
      db.run("UPDATE products SET status='sold', updated_at=? WHERE id=?", sec.now(), t.product_id);
    });
    notify(t.buyer_id, "product_sold", "Purchase completed", "The seller confirmed your purchase. You can now leave a review.", "/purchases");
    return { status: "completed" };
  }, { auth: true }],

  ["POST", "/transactions/:id/cancel", ({ user, params }) => {
    const t = db.get("SELECT * FROM transactions WHERE id=? AND kind='sale'", params.id);
    if (!t || (t.seller_id !== user.id && t.buyer_id !== user.id)) throw new HttpError(404, "Transaction not found");
    if (t.status !== "pending") throw new HttpError(409, "Transaction is not pending");
    db.tx(() => {
      db.run("UPDATE transactions SET status='cancelled' WHERE id=?", t.id);
      db.run("UPDATE products SET status='active', updated_at=? WHERE id=? AND status='reserved'", sec.now(), t.product_id);
    });
    notify(user.id === t.buyer_id ? t.seller_id : t.buyer_id, "transaction_cancelled", "Transaction cancelled", "The reservation was cancelled and the item is available again.", "/messages");
    return { status: "cancelled" };
  }, { auth: true }],

  ...["purchases", "sales"].map(kind => ["GET", `/me/${kind}`, ({ user }) => ({
    items: db.all(`
      SELECT t.id, t.product_id AS productId, t.amount, t.status, t.payment_status AS paymentStatus, t.created_at AS createdAt,
             p.title AS productTitle, (SELECT url FROM product_images i WHERE i.product_id=p.id ORDER BY position LIMIT 1) AS productImage,
             c.name AS counterpartName, c.id AS counterpartId,
             EXISTS(SELECT 1 FROM reviews r WHERE r.transaction_id=t.id AND r.reviewer_id=?) AS reviewed
      FROM transactions t LEFT JOIN products p ON p.id=t.product_id
      JOIN users c ON c.id = ${kind === "purchases" ? "t.seller_id" : "t.buyer_id"}
      WHERE t.kind='sale' AND ${kind === "purchases" ? "t.buyer_id" : "t.seller_id"}=? ORDER BY t.created_at DESC`, user.id, user.id),
  }), { auth: true }]),

  // ---------- Reviews (only after a completed transaction, once per side) ----------
  ["POST", "/reviews", ({ user, body }) => {
    const t = db.get("SELECT * FROM transactions WHERE id=? AND kind='sale'", v.str(body.transactionId, "transactionId", { max: 60 }));
    if (!t || (t.buyer_id !== user.id && t.seller_id !== user.id)) throw new HttpError(404, "Transaction not found");
    if (t.status !== "completed") throw new HttpError(403, "You can only review completed transactions");
    const rating = v.num(body.rating, "rating", { min: 1, max: 5 });
    if (!Number.isInteger(rating)) throw bad("rating must be a whole number from 1 to 5");
    const comment = v.str(body.comment, "comment", { min: 3, max: 1000 });
    const reviewed = t.buyer_id === user.id ? t.seller_id : t.buyer_id;
    if (db.get("SELECT 1 FROM reviews WHERE transaction_id=? AND reviewer_id=?", t.id, user.id)) throw new HttpError(409, "You already reviewed this transaction");
    db.tx(() => {
      db.run("INSERT INTO reviews (id,transaction_id,reviewer_id,reviewed_user_id,rating,comment,created_at) VALUES (?,?,?,?,?,?,?)",
        sec.uid(), t.id, user.id, reviewed, rating, comment, sec.now());
      recomputeRating(reviewed);
    });
    notify(reviewed, "review", "New review", `${user.name} left you a ${rating}★ review.`, "/profile");
    return { status: 201, data: { ok: true } };
  }, { auth: true }],

  // ---------- Safety ----------
  ["POST", "/reports", ({ user, body }) => {
    const targetType = v.oneOf(body.targetType, "targetType", ["listing", "user"]);
    const targetId = v.str(body.targetId, "targetId", { max: 60 });
    const exists = targetType === "listing" ? db.get("SELECT 1 FROM products WHERE id=?", targetId) : db.get("SELECT 1 FROM users WHERE id=?", targetId);
    if (!exists) throw new HttpError(404, "Report target not found");
    if (targetType === "user" && targetId === user.id) throw bad("You cannot report yourself");
    const reason = v.oneOf(body.reason, "reason", REASONS);
    const description = v.str(body.description, "description", { min: 10, max: 1000 });
    db.run("INSERT INTO reports (id,reporter_id,target_type,target_id,reason,description,status,created_at) VALUES (?,?,?,?,?,?,'open',?)",
      sec.uid(), user.id, targetType, targetId, reason, description, sec.now());
    return { status: 201, data: { ok: true } };
  }, { auth: true, rate: "write" }],

  ["POST", "/blocks/:userId", ({ user, params }) => {
    if (params.userId === user.id) throw bad("You cannot block yourself");
    if (!db.get("SELECT 1 FROM users WHERE id=?", params.userId)) throw new HttpError(404, "User not found");
    db.run("INSERT OR IGNORE INTO blocks (blocker_id,blocked_id,created_at) VALUES (?,?,?)", user.id, params.userId, sec.now());
    return { status: 201, data: { ok: true } };
  }, { auth: true }],
  ["DELETE", "/blocks/:userId", ({ user, params }) => {
    db.run("DELETE FROM blocks WHERE blocker_id=? AND blocked_id=?", user.id, params.userId);
    return { ok: true };
  }, { auth: true }],

  // ---------- Notifications ----------
  ["GET", "/me/notifications", ({ user }) => ({
    items: db.all("SELECT id,type,title,message,read,link,created_at AS createdAt FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100", user.id)
      .map(n => ({ ...n, read: !!n.read })),
    unread: db.get("SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read=0", user.id).c,
  }), { auth: true }],
  ["POST", "/notifications/read-all", ({ user }) => { db.run("UPDATE notifications SET read=1 WHERE user_id=?", user.id); return { ok: true }; }, { auth: true }],
  ["POST", "/notifications/:id/read", ({ user, params }) => { db.run("UPDATE notifications SET read=1 WHERE id=? AND user_id=?", params.id, user.id); return { ok: true }; }, { auth: true }],
];

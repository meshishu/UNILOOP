const db = require("../lib/db");
const config = require("../config");
const { HttpError, bad, cookie } = require("../lib/http");
const v = require("../lib/validate");
const sec = require("../lib/security");
const { userSelf, userPublic } = require("../lib/serialize");
const notify = require("../lib/notify");

const USER_SQL = `SELECT u.*, un.name AS university_name FROM users u
                  LEFT JOIN universities un ON un.id = u.university_id`;
const loadUser = (id) => db.get(`${USER_SQL} WHERE u.id = ?`, id);
const maxAge = config.sessionDays * 86400;


module.exports = [
  ["GET", "/universities", () => db.all("SELECT id,name,city,state FROM universities ORDER BY name")],

  ["POST", "/auth/register", ({ body, setCookie }) => {
    const name = v.str(body.name, "name", { min: 2, max: 80 });
    const email = v.email(body.email);
    const password = v.password(body.password);
    const universityId = body.universityId ? v.str(body.universityId, "universityId", { max: 40 }) : null;
    if (universityId && !db.get("SELECT 1 FROM universities WHERE id=?", universityId)) throw bad("Unknown university");
    if (db.get("SELECT 1 FROM users WHERE email=?", email)) throw new HttpError(409, "An account with this email already exists");
    const id = sec.uid();
    db.run(`INSERT INTO users (id,name,email,password_hash,university_id,role,verified,verification_status,rating,rating_count,banned,created_at)
            VALUES (?,?,?,?,?,'user',0,'unverified',0,0,0,?)`,
      id, name, email, sec.hashPassword(password), universityId, sec.now());
    notify(id, "welcome", "Welcome to UNI LOOP", "Verify your university identity to get the Verified Student badge.", "/profile");
    setCookie(cookie("uniloop_session", sec.createSession(id), maxAge));
    return { status: 201, data: { user: userSelf(loadUser(id)) } };
  }, { rate: "auth" }],

  ["POST", "/auth/login", ({ body, setCookie }) => {
    const email = v.email(body.email);
    const u = db.get("SELECT * FROM users WHERE email=?", email);
    // Same message for unknown email / wrong password to avoid account enumeration.
    if (!u || !sec.verifyPassword(String(body.password ?? ""), u.password_hash)) throw new HttpError(401, "Invalid email or password");
    if (u.banned) throw new HttpError(403, "This account has been suspended");
    setCookie(cookie("uniloop_session", sec.createSession(u.id), maxAge));
    return { user: userSelf(loadUser(u.id)) };
  }, { rate: "auth" }],

  ["POST", "/auth/logout", ({ token, setCookie }) => {
    if (token) sec.destroySession(token);
    setCookie(cookie("uniloop_session", "", 0));
    return { ok: true };
  }],

  ["GET", "/auth/me", ({ user }) => ({ user: user ? userSelf(loadUser(user.id)) : null })],

  // Email delivery isn't configured; the reset token is logged server-side in
  // development only. Wire an email provider (SES/SendGrid/Resend) to send it.
  ["POST", "/auth/forgot-password", ({ body }) => {
    const email = v.email(body.email);
    const u = db.get("SELECT id FROM users WHERE email=? AND banned=0", email);
    if (u) {
      const token = require("node:crypto").randomBytes(32).toString("hex");
      db.run("INSERT INTO password_resets (token_hash,user_id,expires_at,used) VALUES (?,?,?,0)",
        sec.sha256(token), u.id, new Date(Date.now() + 3600e3).toISOString());
      if (!config.isProd) console.log(`[dev] password reset token for ${email}: ${token}`);
    }
    return { status: 202, data: { message: "If an account exists, a reset link has been sent." } };
  }, { rate: "auth" }],

  ["POST", "/auth/reset-password", ({ body }) => {
    const token = v.str(body.token, "token", { max: 128 });
    const password = v.password(body.password);
    const r = db.get("SELECT * FROM password_resets WHERE token_hash=? AND used=0 AND expires_at>?", sec.sha256(token), sec.now());
    if (!r) throw bad("Reset link is invalid or has expired");
    db.tx(() => {
      db.run("UPDATE users SET password_hash=? WHERE id=?", sec.hashPassword(password), r.user_id);
      db.run("UPDATE password_resets SET used=1 WHERE token_hash=?", r.token_hash);
      db.run("DELETE FROM sessions WHERE user_id=?", r.user_id); // sign out everywhere
    });
    return { ok: true };
  }, { rate: "auth" }],

  ["PATCH", "/users/me", ({ user, body }) => {
    const name = body.name !== undefined ? v.str(body.name, "name", { min: 2, max: 80 }) : user.name;
    const phone = body.phone !== undefined ? v.str(body.phone, "phone", { min: 7, max: 20, required: false }) : user.phone;
    const campus = body.campus !== undefined ? v.str(body.campus, "campus", { max: 80, required: false }) : user.campus;
    const photo = body.photoURL !== undefined ? (body.photoURL === null ? null : v.imageUrl(body.photoURL)) : user.photo_url;
    // role, verified, rating, banned are intentionally NOT updatable here.
    db.run("UPDATE users SET name=?, phone=?, campus=?, photo_url=? WHERE id=?", name, phone, campus, photo, user.id);
    return { user: userSelf(loadUser(user.id)) };
  }, { auth: true }],

  ["GET", "/users/:id", ({ params }) => {
    const u = db.get(`${USER_SQL} WHERE u.id=? AND u.banned=0`, params.id);
    if (!u) throw new HttpError(404, "User not found");
    const reviews = db.all(
      `SELECT r.id, r.rating, r.comment, r.created_at AS createdAt, rv.name AS reviewerName
       FROM reviews r JOIN users rv ON rv.id = r.reviewer_id
       WHERE r.reviewed_user_id=? ORDER BY r.created_at DESC LIMIT 50`, u.id);
    const listings = db.get("SELECT COUNT(*) c FROM products WHERE seller_id=? AND status='active' AND moderation_status='approved'", u.id).c;
    return { user: userPublic(u), activeListings: listings, reviews };
  }],

  // ---- University verification (the platform's key differentiator) ----
  ["POST", "/verification", ({ user, body }) => {
    if (user.verified) throw new HttpError(409, "You are already verified");
    if (db.get("SELECT 1 FROM verification_requests WHERE user_id=? AND status='pending'", user.id))
      throw new HttpError(409, "You already have a pending verification request");
    const universityId = v.str(body.universityId, "universityId", { max: 40 });
    const uni = db.get("SELECT * FROM universities WHERE id=?", universityId);
    if (!uni) throw bad("Unknown university");
    const universityEmail = v.email(body.universityEmail);
    const studentId = v.str(body.studentIdNumber, "studentIdNumber", { min: 4, max: 30 });
    const documentPath = body.documentPath ? v.str(body.documentPath, "documentPath", { max: 100 }) : null;
    if (documentPath && !/^private\/[a-f0-9]{32}\.(jpg|png|webp|pdf)$/.test(documentPath)) throw bad("Invalid document reference");
    const match = universityEmail.endsWith("@" + uni.email_domain) || universityEmail.endsWith("." + uni.email_domain) ? 1 : 0;
    const id = sec.uid();
    db.tx(() => {
      db.run(`INSERT INTO verification_requests (id,user_id,university_id,student_id_number,university_email,email_domain_match,document_path,status,created_at)
              VALUES (?,?,?,?,?,?,?,'pending',?)`, id, user.id, universityId, studentId, universityEmail, match, documentPath, sec.now());
      db.run("UPDATE users SET verification_status='pending' WHERE id=?", user.id);
    });
    return { status: 201, data: { id, status: "pending", emailDomainMatch: !!match } };
  }, { auth: true }],

  ["GET", "/verification/me", ({ user }) => ({
    requests: db.all(`SELECT id,university_id AS universityId,status,admin_comment AS adminComment,created_at AS createdAt
                      FROM verification_requests WHERE user_id=? ORDER BY created_at DESC`, user.id),
  }), { auth: true }],
];

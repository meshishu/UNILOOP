const crypto = require("node:crypto");
const db = require("./db");
const config = require("../config");

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}
function verifyPassword(pw, stored) {
  const [saltHex, hashHex] = String(stored).split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(pw, Buffer.from(saltHex, "hex"), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + config.sessionDays * 864e5).toISOString();
  db.run("INSERT INTO sessions (token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)",
    sha256(token), userId, expires, new Date().toISOString());
  return token;
}
function userForToken(token) {
  if (!token) return null;
  return db.get(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.banned = 0`,
    sha256(token), new Date().toISOString()) || null;
}
const destroySession = (token) => db.run("DELETE FROM sessions WHERE token_hash = ?", sha256(token));
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

module.exports = { hashPassword, verifyPassword, sha256, createSession, userForToken, destroySession, uid, now };

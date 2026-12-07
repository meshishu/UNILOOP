const { bad } = require("./http");

const str = (v, name, { min = 1, max = 1000, required = true } = {}) => {
  if (v === undefined || v === null || v === "") { if (required) throw bad(`${name} is required`); return null; }
  if (typeof v !== "string") throw bad(`${name} must be text`);
  const t = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  if (t.length < min) throw bad(`${name} must be at least ${min} characters`);
  if (t.length > max) throw bad(`${name} must be at most ${max} characters`);
  return t;
};
const num = (v, name, { min = 0, max = 1e9, required = true } = {}) => {
  if (v === undefined || v === null || v === "") { if (required) throw bad(`${name} is required`); return null; }
  const n = Number(v);
  if (!Number.isFinite(n)) throw bad(`${name} must be a number`);
  if (n < min || n > max) throw bad(`${name} must be between ${min} and ${max}`);
  return Math.round(n * 100) / 100;
};
const oneOf = (v, name, list, { required = true } = {}) => {
  if (v === undefined || v === null || v === "") { if (required) throw bad(`${name} is required`); return null; }
  if (!list.includes(v)) throw bad(`${name} must be one of: ${list.join(", ")}`);
  return v;
};
const email = (v) => {
  const e = str(v, "email", { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw bad("email is not valid");
  return e;
};
const password = (v) => {
  if (typeof v !== "string" || v.length < 8 || v.length > 128) throw bad("password must be 8–128 characters");
  if (!/[A-Za-z]/.test(v) || !/[0-9]/.test(v)) throw bad("password must contain letters and numbers");
  return v;
};
const bool = (v, d = false) => (v === undefined || v === null ? d : v === true || v === 1 || v === "true" ? 1 : 0);
const imageUrl = (u) => {
  if (typeof u !== "string" || u.length > 500) throw bad("invalid image URL");
  if (/^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp|gif)$/.test(u) || /^https:\/\/[^\s]+$/.test(u)) return u;
  throw bad("images must be uploaded files or https URLs");
};
module.exports = { str, num, oneOf, email, password, bool, imageUrl };

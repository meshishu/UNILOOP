const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const config = require("../config");

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
const db = new DatabaseSync(config.dbPath);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
db.exec(fs.readFileSync(path.join(__dirname, "..", "schema.sql"), "utf8"));

let depth = 0;
const cache = new Map();
function stmt(sql) {
  let s = cache.get(sql);
  if (!s) { s = db.prepare(sql); cache.set(sql, s); }
  return s;
}
const clean = (p) => p.map(v => (v === undefined ? null : typeof v === "boolean" ? Number(v) : v));

module.exports = {
  raw: db,
  all: (sql, ...p) => stmt(sql).all(...clean(p)),
  get: (sql, ...p) => stmt(sql).get(...clean(p)),
  run: (sql, ...p) => stmt(sql).run(...clean(p)),
  // Re-entrant: nested calls join the outer transaction.
  tx(fn) {
    if (depth > 0) return fn();
    db.exec("BEGIN IMMEDIATE"); depth++;
    try { const r = fn(); db.exec("COMMIT"); return r; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
    finally { depth--; }
  },
};

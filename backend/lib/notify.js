const db = require("./db");
const { uid, now } = require("./security");
module.exports = function notify(userId, type, title, message, link) {
  db.run("INSERT INTO notifications (id,user_id,type,title,message,read,link,created_at) VALUES (?,?,?,?,?,0,?,?)",
    uid(), userId, type, title, message, link || null, now());
};

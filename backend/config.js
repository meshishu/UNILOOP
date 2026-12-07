const path = require("node:path");
const env = process.env;
const isProd = env.NODE_ENV === "production";

const config = {
  isProd,
  port: Number(env.PORT || 4000),
  dbPath: env.DB_PATH || path.join(__dirname, "data", "uniloop.db"),
  uploadDir: env.UPLOAD_DIR || path.join(__dirname, "uploads"),
  allowedOrigins: (env.ALLOWED_ORIGINS || "http://localhost:3000").split(",").map(s => s.trim()),
  cookieDomain: env.COOKIE_DOMAIN || "",
  sessionDays: Number(env.SESSION_DAYS || 14),
  rateLimitDisabled: env.RATE_LIMIT_DISABLED === "1",
  razorpay: {
    keyId: env.RAZORPAY_KEY_ID || "",
    keySecret: env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET || "",
  },
  // Prices in INR (from the product spec)
  plans: {
    boost:      { amount: 29, days: 7,  label: "Boost" },
    featured:   { amount: 49, days: 14, label: "Featured Listing" },
    seller_pro: { amount: 99, days: 30, label: "Seller Pro (monthly)" },
  },
};
module.exports = config;

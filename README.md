# UNI LOOP — Student & Public Marketplace

*Buy. Sell. Connect. Around Your Campus.*

A full-stack marketplace: **Next.js 14 + TypeScript + Tailwind** frontend and a **zero-dependency Node 22 REST API on SQLite** (portable SQL schema, student data included).

```
uniloop/
├─ src/               Next.js frontend (App Router)
├─ backend/           REST API, SQL schema, seed script, 71-test suite
│   ├─ schema.sql     20-table relational schema
│   ├─ seed.js        demo data (8 universities, 50 students, 41 listings, chats, offers, reviews…)
│   ├─ routes/        auth, products, marketplace, admin, payments
│   └─ test/          end-to-end API tests
└─ database/
    ├─ schema.sql             schema only
    ├─ uniloop_full_dump.sql  schema + all demo data (load into any SQLite)
    └─ students.csv           the 50 seeded students (ID, university, department, course, year, hostel…)
```

## Run it locally

Requires **Node ≥ 22.13** (uses the built-in `node:sqlite`; the backend has no npm dependencies).

```bash
npm install                 # frontend deps
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:4000/api
npm run seed                # creates backend/data/uniloop.db with demo data
npm run backend             # API on http://localhost:4000/api      (terminal 1)
npm run dev                 # site on http://localhost:3000         (terminal 2)
npm run test:backend        # 71 end-to-end API tests
```

**Demo logins** (seed data only — delete/rotate before any public deployment)

| Account | Email | Password |
|---|---|---|
| Admin | `admin@uniloop.app` | `Admin@12345` |
| Verified student (seller) | `ananya@lpu.in` | `Password@123` |
| Verified student | `rohan@lpu.in` | `Password@123` |
| Non‑student user | `simran@gmail.com` | `Password@123` |

All 50 seeded students share `Password@123`; emails are in `database/students.csv`.

## What's implemented

**Backend (tested)** — register/login/logout with server-side sessions (HttpOnly cookie), password reset, profile; products CRUD with search / 12 filters / 5 sorts / pagination; image upload with magic-byte validation; wishlist with price-drop flags; chat with unread state, block & report; offers (accept / reject / counter, 48 h expiry); reservations → seller confirms → sold; reviews only after a completed transaction (one per side, ratings recomputed from real rows); notifications; university verification (private document upload, admin approve/reject); full admin API (stats, analytics, users, ban, listing moderation, reports, verification, transactions, revenue, categories, ads); Razorpay order / verify / webhook code.

**Frontend** — home, explore (working filter form), category, product details (chat / offer / reserve / save / share / report), sell + edit listing (drag-drop, reorder, preview, draft), login / register / forgot + reset password, profile with verification form, public seller profile, my listings, wishlist, messages, offers, purchases & sales (confirm, cancel, review), notifications, settings, admin dashboard (8 tabs), and the About / How it works / Safety / Terms / Privacy / Help / Contact pages.

## Security model

scrypt password hashing (unique salt) · session tokens stored only as SHA‑256 hashes · HttpOnly + SameSite=Lax cookies (+ `Secure`, optional `Domain` in production) · Origin check on all state-changing requests · role checks on every admin route, enforced server-side · all SQL parameterised (LIKE wildcards escaped) · strict input validation · `role`, `verified`, `rating`, `banned` are never client-writable · rate limits (login brute-force, writes, uploads, global) · upload type sniffing + size caps · verification documents live outside the public folder and are served only to their owner or an admin · security headers (`nosniff`, CSP `default-src 'none'`, `X-Frame-Options`, HSTS in production) · ban kills sessions and hides listings · payment success is **only** accepted from an HMAC-verified webhook/signature.

## Honest status — read before launching

- **Verified by running:** the backend (71 passing tests, plus a live-server check of every endpoint the frontend calls) and the SQL dump (loads cleanly).
- **Not verified by running:** the Next.js frontend. It was written in an environment without network access, so `npm install` / `next build` were **not run**. It passes esbuild syntax checks and a TypeScript pass against stub typings; expect to fix a few small type/lint issues on first build.
- **Payments:** Razorpay code is written but has **never been run against Razorpay**. Without keys the API returns 503 and nothing is faked. The frontend has no checkout UI yet (plans/boost/featured are API-ready only). Item sales are cash-in-person by design.
- **Not built:** email delivery (password-reset tokens are only logged in dev — plug in SES/SendGrid/Resend), email/phone OTP verification, Google login, real-time chat (it polls every 5 s), distance-based search (location is text matching), seller-pro feature gating, and image CDN/thumbnails.
- **Placeholders:** Terms and Privacy pages are templates — get them reviewed by a lawyer. Seed images are Unsplash placeholders.
- **Scale:** SQLite on one server is fine for a campus launch. For multi-server scale, move to PostgreSQL (the schema is deliberately simple to port; I haven't tested a Postgres port) and object storage (S3/R2) for uploads.

## Deploying (outline)

1. Backend on a host with a **persistent disk** (Render/Fly/Railway/VPS): `NODE_ENV=production`, `ALLOWED_ORIGINS=https://your-site`, `COOKIE_DOMAIN=.your-domain.com`, `DB_PATH` and `UPLOAD_DIR` on the persistent disk, run `node backend/seed.js` once **only for demo** (otherwise start empty and create your admin directly in SQL).
2. Frontend on Vercel/Netlify: `NEXT_PUBLIC_API_URL=https://api.your-domain.com/api`. Put the app and API on subdomains of the same site so the session cookie works.
3. Put the API behind HTTPS (the cookie is `Secure` in production) and back up the DB file.
4. For payments: set `RAZORPAY_KEY_ID/SECRET`, add a webhook in the Razorpay dashboard pointing to `/api/payments/webhook` (events `payment.captured`, `order.paid`) with `RAZORPAY_WEBHOOK_SECRET`, and build the checkout button against `POST /api/payments/orders` + `/api/payments/verify`.

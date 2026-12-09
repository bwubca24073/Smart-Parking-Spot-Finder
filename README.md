<<<<<<< HEAD
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
=======
# 🚗 ParkPilot – Smart Parking Spot Finder & Booking System

A full-stack smart-parking platform: drivers find the best lot for a *specific time window*, reserve a guaranteed
slot, and get a QR ticket; operators watch live occupancy, revenue and security events; IoT sensors feed real-time
availability.

**Stack:** React 19 · Vite · React Router · Recharts · Leaflet · Node.js · Express 5 · MongoDB/Mongoose · JWT · Server-Sent Events

---

## ✨ What it does

| Area | Features |
|---|---|
| **Smart search** | Filter by time window, duration, vehicle, price, safety features. "Best match" ranking = 35 % distance + 25 % price + 20 % safety + 20 % free space. |
| **Real reservations** | Pick an arrival time & duration → the system assigns a specific slot number. **No double booking, even under concurrent requests** (see below). |
| **Dynamic pricing** | Peak hours ×1.2, nights ×0.85, vehicle type (bike ×0.5, SUV ×1.3) and **demand surge** (×1.1 → ×1.4 as the lot fills). Full breakdown shown before paying. |
| **Live availability** | IoT sensors + active reservations → live "free / occupied / reserved" per lot, pushed to every open browser via SSE. Live map with colour-coded pins. |
| **Demand forecast** | Next-12-hour expected occupancy from existing reservations + 14 days of history. |
| **Tickets** | 8-character code + QR per booking. Gate staff check cars in/out; overstay fees (1.5× per half hour); early exit frees the slot. |
| **Cancellation policy** | ≥ 60 min before start: full refund · < 60 min: 50 % · after start: none. Slot is released instantly. No-shows are auto-released after 30 min. |
| **Safety measurements** | Every lot has a 0–100 **safety score** (CCTV 30, guard 30, lighting 25, controlled entry 15) plus covered / EV / accessible badges. Filter & sort by safety. |
| **Analytics** | Driver dashboard (spend, hours, top lots). Operator console: revenue, bookings by hour (peak detection), top lots, outcome & vehicle mix, live occupancy. |
| **Admin** | Lot CRUD, gate check-in/out, booking search, audit log, user list. |

---

## 🚀 Quick start

**Prerequisites:** Node 20+ and a MongoDB (local install, Docker, or a free MongoDB Atlas cluster).

```bash
# 1. install everything
npm run install:all

# 2. configure the API
cp server/.env.example server/.env        # then edit MONGO_URI and set a long random JWT_SECRET
cp .env.example .env                      # front-end -> API url (default is fine locally)

# 3. load demo data (8 lots, ~3,600 historical bookings so charts aren't empty)
npm run seed:reset

# 4. run web (http://localhost:5173) + API (http://localhost:5000)
npm run dev:all

# 5. (optional) simulate IoT sensors streaming live occupancy
npm run simulate
```

### Payments and verified tickets

Online UPI/card bookings use Razorpay Standard Checkout. Create test-mode keys in the Razorpay Dashboard and add
`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `VITE_RAZORPAY_KEY_ID` to the environment files before enabling online
payments. The server creates the order, verifies the HMAC signature, and only then marks the booking paid. Without keys,
the UI will show a configuration error; pay-at-venue remains available.

Booking QR codes contain a signed, expiring ticket token rather than only a display code. Gate software can submit the
token to `POST /api/payments/ticket/verify` with an admin access token to validate the booking before check-in.

**Demo logins** (created by the seed – change before deploying anywhere public)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@parkpilot.dev` | `Admin@12345` |
| Driver | `demo@parkpilot.dev` | `Demo@12345` |

Generate a strong secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

---

## 🧱 Architecture

```
React SPA ──HTTPS/JSON──▶ Express API ──▶ MongoDB
   ▲  ▲                      │  ▲
   │  └──── SSE (live) ──────┘  └── IoT sensors  POST /api/iot/telemetry  (x-api-key)
   └── access token in memory; refresh token in httpOnly cookie
```

```
server/
  app.js, server.js        app factory (testable) + bootstrap & cron-style maintenance
  config/                  env validation (refuses to start with a weak/missing JWT_SECRET)
  models/                  User, Parking, Booking, SlotLock, Favorite, RefreshToken, AuditLog
  routes/                  auth, parking, bookings, favorites, analytics, admin, iot
  lib/                     pricing.js (pure), availability.js, buckets.js, sse.js, tokens.js, audit.js
  middleware/              auth (JWT + roles), validate (zod), rate limits, error handler
  scripts/                 seed.js, simulate-iot.js
  test/                    34 automated tests
src/
  api/client.js            axios + silent token refresh (single-flight)
  context/AuthContext.jsx  real session handling
  pages/ components/ hooks/ lib/ styles/
```

### How double-booking is prevented
Time is split into 30-minute buckets. A booking inserts one `SlotLock {parking, slot, bucket}` per bucket it covers, and a
**unique index** on `(parking, slot, bucket)` makes MongoDB itself reject any overlapping insert. If a slot is grabbed
a millisecond earlier, the request rolls back its partial locks and tries the next free slot. This needs no transactions,
so it works on a plain local MongoDB as well as Atlas. Locks auto-expire through a TTL index.
The test suite fires 8 simultaneous requests at 1 slot and 10 at 4 slots and asserts exactly 1 / 4 succeed.

### Live availability formula
`free = total − max(sensor count, checked-in cars) − confirmed bookings whose time has started but haven't arrived`.
Sensor readings older than 5 minutes are ignored, so a dead sensor can't mark a lot full forever.

---

## 🔐 Security measures

| Threat | Mitigation |
|---|---|
| Password theft | bcrypt (cost 12), password policy (8–72 chars, letter + number), hashes never returned (`select:false`) |
| Brute force | Per-IP rate limit on auth routes + **account lock** for 15 min after 5 failed logins |
| User enumeration | Identical error for unknown email / wrong password; dummy hash compare keeps timing equal |
| Token theft (XSS) | Short-lived (15 min) access token kept **in memory only**; refresh token is an **httpOnly, SameSite** cookie, stored server-side only as a SHA-256 hash |
| Stolen refresh token | **Rotation + reuse detection**: replaying an old token revokes the whole session family |
| CSRF | SameSite cookie + `X-Requested-With` header required on cookie endpoints + CORS allow-list |
| Privilege escalation | Role is never accepted from the client; admin routes use `requireRole('admin')`; lot management was previously unauthenticated |
| IDOR | Bookings/favourites are scoped to the caller; cancelling someone else's booking → 403 |
| NoSQL injection | Every input validated with **zod** (types enforced), regex input escaped |
| Abuse | Body size limit 10 kb, max 5 active bookings per user, one vehicle can't hold overlapping bookings |
| Header attacks | `helmet`, `x-powered-by` removed |
| Info leaks | Generic 500 messages, no stack traces |
| IoT spoofing | Device API key compared in constant time, separate rate limit |
| Forensics | Audit log (logins, failures, lockouts, bookings, admin actions) with 90-day TTL, viewable in the Security tab |
| Sessions | Logout revokes the token; changing password signs out every device |

---

## 🧪 Tests

```bash
npm test          # needs a running MongoDB (uses database "parkpilot_test", wiped each run)
```
34 tests: pricing unit tests; auth (weak passwords, role escalation, NoSQL injection, lockout, refresh rotation & theft
detection); booking (validation, concurrency races, overlap rules, cancel permissions, refund, check-in/out, overstay,
no-show job); IoT auth; search ranking/filters; favourites; analytics permissions; security headers.
Verified on both a replica-set and a standalone MongoDB.

---

## 🔌 API overview

| Method & path | Access | Purpose |
|---|---|---|
| `POST /api/auth/register` `login` `refresh` `logout` | public / cookie | session handling |
| `GET/PATCH /api/auth/me`, `POST /api/auth/change-password` | user | profile |
| `GET /api/parking?lat&lng&start&duration&vehicleType&q&maxPrice&features&sort` | public | smart search |
| `GET /api/parking/:id` · `/:id/forecast` | public | details, quote, slot map · 12-hour forecast |
| `POST/PUT/DELETE /api/parking` | **admin** | manage lots |
| `POST /api/bookings` · `GET /my` · `GET /:id` · `PUT /:id/cancel` | user | reservations |
| `GET/POST/DELETE /api/favorites` | user | saved lots |
| `GET /api/analytics/me` · `/admin` | user / admin | dashboards |
| `POST /api/admin/bookings/check-in` `check-out` · `GET /bookings /audit /users` | **admin** | gate & monitoring |
| `POST /api/iot/telemetry` | device key | sensor readings `{parkingId, occupied}` |
| `GET /api/stream` | public | live occupancy (SSE) |

---

## ⚠️ Honest limitations (good viva answers)

* Razorpay test mode is supported; switch to live keys only after configuring webhooks and a production HTTPS origin.
* **IoT is simulated** by `npm run simulate`, which calls the same endpoint real ESP32/ultrasonic hardware would.
* **The forecast is a transparent heuristic**, not machine learning. Replacing it with a trained model is a natural extension.
* No email/SMS verification or password reset yet (needs an email provider).
* Seed coordinates are approximate sample locations; time-of-day pricing uses a fixed UTC offset (`TZ_OFFSET_MIN`, default IST).
* `src/assets/videos/hero.mp4` is ~43 MB – compress it before deploying.

## 🔭 Future work
Payment gateway · email/OTP verification · push notifications when a favourite lot frees up · ANPR camera
check-in · per-device IoT keys · ML demand prediction · multi-operator (tenant) support · Docker compose.
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)

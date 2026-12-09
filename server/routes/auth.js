const router = require("express").Router();
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const { env } = require("../config/env");
const { validate, z } = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiters");
const { signAccess, issueRefresh, clearRefreshCookie, sha256, COOKIE } = require("../lib/tokens");
const { audit } = require("../lib/audit");
const { AppError, bad, unauthorized, notFound } = require("../lib/errors");

const MAX_FAILS = 5;
const LOCK_MIN = 15;

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[A-Za-z]/, "Password needs at least one letter")
  .regex(/\d/, "Password needs at least one number");

const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role });

// Compare against a dummy hash when the user doesn't exist, so response time doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", env.BCRYPT_ROUNDS);

// CSRF defence for cookie-based endpoints: browsers can't add a custom header cross-site without a CORS preflight, which we only allow for our own origin.
const requireXhr = (req, _res, next) => {
  if (req.get("x-requested-with") !== "XMLHttpRequest") throw bad("Missing X-Requested-With header");
  next();
};

router.post(
  "/register",
  authLimiter,
  validate({
    body: z.object({
      name: z.string().trim().min(2, "Name is too short").max(60),
      email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
      password,
    }),
  }),
  async (req, res) => {
    const { name, email, password: pw } = req.valid.body;
    if (await User.exists({ email })) throw bad("Email already registered");
    const user = await User.create({
      name, email,
      password: await bcrypt.hash(pw, env.BCRYPT_ROUNDS),
      role: "user", // role can never be chosen by the client
    });
    await issueRefresh(res, req, user._id);
    audit(req, "auth.register", { actor: user._id, actorEmail: email });
    res.status(201).json({ token: signAccess(user), user: publicUser(user) });
  }
);

router.post(
  "/login",
  authLimiter,
  validate({ body: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72) }) }),
  async (req, res) => {
    const { email, password: pw } = req.valid.body;
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      await bcrypt.compare(pw, DUMMY_HASH);
      audit(req, "auth.login_failed", { actorEmail: email, meta: { reason: "unknown_email" } });
      throw unauthorized("Invalid email or password");
    }
    if (user.lockUntil && user.lockUntil > new Date()) {
      const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
      throw new AppError(423, `Account temporarily locked. Try again in ${mins} min.`);
    }
    if (!(await bcrypt.compare(pw, user.password))) {
      user.failedLogins += 1;
      const locked = user.failedLogins >= MAX_FAILS;
      if (locked) {
        user.lockUntil = new Date(Date.now() + LOCK_MIN * 60000);
        user.failedLogins = 0;
      }
      await user.save();
      audit(req, locked ? "auth.account_locked" : "auth.login_failed", { actor: user._id, actorEmail: email });
      throw unauthorized("Invalid email or password");
    }

    user.failedLogins = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();
    await issueRefresh(res, req, user._id);
    audit(req, "auth.login", { actor: user._id, actorEmail: email });
    res.json({ token: signAccess(user), user: publicUser(user) });
  }
);

// Silent re-login: swaps the httpOnly refresh cookie for a new access token (and rotates the cookie).
router.post("/refresh", requireXhr, async (req, res) => {
  const raw = req.cookies?.[COOKIE];
  if (!raw) throw unauthorized("No session");
  const rec = await RefreshToken.findOne({ tokenHash: sha256(raw) });
  if (!rec || rec.expiresAt < new Date()) {
    clearRefreshCookie(res);
    throw unauthorized("Session expired");
  }
  if (rec.revokedAt) {
    // A rotated token was presented again -> likely stolen. Kill the whole login family,
    // except for a 10s grace window that covers two tabs refreshing at the same moment.
    if (Date.now() - rec.revokedAt.getTime() > 10000) {
      await RefreshToken.updateMany({ family: rec.family, revokedAt: null }, { revokedAt: new Date() });
      audit(req, "auth.refresh_reuse_detected", { actor: rec.user });
    }
    clearRefreshCookie(res);
    throw unauthorized("Session expired");
  }
  const user = await User.findById(rec.user);
  if (!user) throw unauthorized("Session expired");
  rec.revokedAt = new Date();
  await rec.save();
  await issueRefresh(res, req, user._id, rec.family);
  res.json({ token: signAccess(user), user: publicUser(user) });
});

router.post("/logout", requireXhr, async (req, res) => {
  const raw = req.cookies?.[COOKIE];
  if (raw) await RefreshToken.updateOne({ tokenHash: sha256(raw), revokedAt: null }, { revokedAt: new Date() });
  clearRefreshCookie(res);
  res.json({ success: true });
});

router.get("/me", authenticate, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw notFound("User not found");
  res.json({ user: publicUser(user) });
});

router.patch(
  "/me",
  authenticate,
  validate({ body: z.object({ name: z.string().trim().min(2).max(60) }) }),
  async (req, res) => {
    const user = await User.findByIdAndUpdate(req.user.id, { name: req.valid.body.name }, { new: true });
    res.json({ user: publicUser(user) });
  }
);

router.post(
  "/change-password",
  authenticate,
  authLimiter,
  validate({ body: z.object({ currentPassword: z.string().min(1).max(72), newPassword: password }) }),
  async (req, res) => {
    const user = await User.findById(req.user.id).select("+password");
    if (!(await bcrypt.compare(req.valid.body.currentPassword, user.password))) throw bad("Current password is incorrect");
    user.password = await bcrypt.hash(req.valid.body.newPassword, env.BCRYPT_ROUNDS);
    user.passwordChangedAt = new Date();
    await user.save();
    await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() }); // sign out everywhere
    clearRefreshCookie(res);
    audit(req, "auth.password_changed");
    res.json({ success: true, message: "Password updated. Please log in again." });
  }
);

module.exports = router;

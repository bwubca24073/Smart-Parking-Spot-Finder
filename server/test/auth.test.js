const test = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");
const RefreshToken = require("../models/RefreshToken");

test.before(h.start);
test.after(h.stop);
const XHR = { "X-Requested-With": "XMLHttpRequest" };

test("register: weak passwords and bad emails are rejected", async () => {
  let r = await h.api("POST", "/api/auth/register", { body: { name: "Ann", email: "ann@x.dev", password: "short1" } });
  assert.equal(r.status, 400);
  r = await h.api("POST", "/api/auth/register", { body: { name: "Ann", email: "ann@x.dev", password: "onlyletters" } });
  assert.equal(r.status, 400);
  r = await h.api("POST", "/api/auth/register", { body: { name: "Ann", email: "not-an-email", password: "Passw0rd1" } });
  assert.equal(r.status, 400);
});

test("register: cannot self-assign admin role; refresh cookie is httpOnly", async () => {
  const r = await h.api("POST", "/api/auth/register", { body: { name: "Mallory", email: "m@x.dev", password: "Passw0rd1", role: "admin" } });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, "user");
  const set = r.raw.headers.get("set-cookie");
  assert.match(set, /HttpOnly/i);
  assert.match(set, /SameSite=Lax/i);
  const dup = await h.api("POST", "/api/auth/register", { body: { name: "Mallory", email: "M@x.dev", password: "Passw0rd1" } });
  assert.equal(dup.status, 400); // duplicate (case-insensitive)
});

test("login: NoSQL-injection payload is rejected", async () => {
  const r = await h.api("POST", "/api/auth/login", { body: { email: { $ne: null }, password: { $ne: null } } });
  assert.equal(r.status, 400);
});

test("login: same message for unknown email and wrong password", async () => {
  const u = await h.makeUser();
  const a = await h.api("POST", "/api/auth/login", { body: { email: "nobody@x.dev", password: "Passw0rd1" } });
  const b = await h.api("POST", "/api/auth/login", { body: { email: u.email, password: "Wrong-pass1" } });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.body.message, b.body.message);
});

test("login: account locks after 5 wrong passwords, even for the right password", async () => {
  const u = await h.makeUser();
  for (let i = 0; i < 5; i++) await h.api("POST", "/api/auth/login", { body: { email: u.email, password: "Wrong-pass1" } });
  const r = await h.api("POST", "/api/auth/login", { body: { email: u.email, password: u.password } });
  assert.equal(r.status, 423);
});

test("protected routes need a valid token", async () => {
  assert.equal((await h.api("GET", "/api/auth/me")).status, 401);
  assert.equal((await h.api("GET", "/api/auth/me", { token: "garbage" })).status, 401);
  const u = await h.makeUser();
  assert.equal((await h.api("GET", "/api/auth/me", { token: u.token })).status, 200);
});

test("refresh: needs the XHR header (CSRF guard) and rotates the token", async () => {
  const u = await h.makeUser();
  assert.equal((await h.api("POST", "/api/auth/refresh", { cookie: u.cookie })).status, 400);
  const r1 = await h.api("POST", "/api/auth/refresh", { cookie: u.cookie, headers: XHR });
  assert.equal(r1.status, 200);
  assert.ok(r1.body.token);
  assert.ok(r1.cookie && r1.cookie !== u.cookie, "cookie must rotate");
});

test("refresh: replaying a rotated token revokes the whole session family", async () => {
  const u = await h.makeUser();
  const r1 = await h.api("POST", "/api/auth/refresh", { cookie: u.cookie, headers: XHR }); // u.cookie now revoked
  // inside the 10s grace window: rejected but family survives
  assert.equal((await h.api("POST", "/api/auth/refresh", { cookie: u.cookie, headers: XHR })).status, 401);
  assert.equal((await h.api("POST", "/api/auth/refresh", { cookie: r1.cookie, headers: XHR })).status, 200);
  // outside the window: treated as theft -> everything in the family dies
  await RefreshToken.updateMany({ user: u.id, revokedAt: { $ne: null } }, { revokedAt: new Date(Date.now() - 60000) });
  assert.equal((await h.api("POST", "/api/auth/refresh", { cookie: u.cookie, headers: XHR })).status, 401);
  const live = await RefreshToken.countDocuments({ user: u.id, revokedAt: null });
  assert.equal(live, 0);
});

test("logout revokes the refresh token; change-password signs out everywhere", async () => {
  const u = await h.makeUser();
  await h.api("POST", "/api/auth/logout", { cookie: u.cookie, headers: XHR });
  assert.equal((await h.api("POST", "/api/auth/refresh", { cookie: u.cookie, headers: XHR })).status, 401);

  const v = await h.makeUser();
  let r = await h.api("POST", "/api/auth/change-password", { token: v.token, body: { currentPassword: "nope-nope1", newPassword: "NewPassw0rd1" } });
  assert.equal(r.status, 400);
  r = await h.api("POST", "/api/auth/change-password", { token: v.token, body: { currentPassword: v.password, newPassword: "NewPassw0rd1" } });
  assert.equal(r.status, 200);
  assert.equal((await h.api("POST", "/api/auth/refresh", { cookie: v.cookie, headers: XHR })).status, 401);
  assert.equal((await h.api("POST", "/api/auth/login", { body: { email: v.email, password: "NewPassw0rd1" } })).status, 200);
});

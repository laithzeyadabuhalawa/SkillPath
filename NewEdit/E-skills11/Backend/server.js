"use strict";

const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const os = require("node:os");
const express = require("express");
const compression = require("compression");
const helmet = require("helmet");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const { DatabaseSync } = require("node:sqlite");
const { rateLimit } = require("express-rate-limit");
const dotenv = require("dotenv");

const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "Data");
const UPLOAD_DIR = path.join(DATA_DIR, "Uploads");
const FRONTEND_DIR = path.join(ROOT, "Frontend");
dotenv.config({ path: path.join(ROOT, "Securty", ".env") });

for (const directory of [DATA_DIR, UPLOAD_DIR]) fs.mkdirSync(directory, { recursive: true });

const isProduction = process.env.NODE_ENV === "production";
const port = Number.parseInt(process.env.PORT || "3000", 10);
const host = process.env.HOST || "0.0.0.0";
const configuredAppOrigin = process.env.APP_ORIGIN?.trim();
let appOrigin = configuredAppOrigin || `http://localhost:${port}`;
if (isProduction) {
  if (!configuredAppOrigin) throw new Error("Set APP_ORIGIN to the public HTTPS origin before starting in production.");
  let parsedAppOrigin;
  try { parsedAppOrigin = new URL(configuredAppOrigin); } catch (_) {
    throw new Error("APP_ORIGIN must be a valid public HTTPS origin.");
  }
  if (parsedAppOrigin.protocol !== "https:" || parsedAppOrigin.pathname !== "/" || parsedAppOrigin.search || parsedAppOrigin.hash || parsedAppOrigin.username || parsedAppOrigin.password) {
    throw new Error("APP_ORIGIN must contain only the public HTTPS origin, without a path.");
  }
  appOrigin = parsedAppOrigin.origin;
}
const sessionSecret = process.env.SESSION_SECRET || "development-session-secret-change-before-publishing";
const otpSecret = process.env.OTP_SECRET || "development-otp-secret-change-before-publishing";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const OTP_MS = 10 * 60 * 1000;
const SESSION_COOKIE = "skillpath_session";
const DEVICE_COOKIE = "skillpath_device";
const DATA_KEYS = new Set(["sp-prog", "sp-prefs", "sp-msgs", "sp-coach"]);

const hasWeakSecret = (secret) => secret.length < 32 || /^(development-|replace-|change-)/i.test(secret);
if (isProduction && (hasWeakSecret(sessionSecret) || hasWeakSecret(otpSecret))) {
  throw new Error("Set strong SESSION_SECRET and OTP_SECRET values in Securty/.env before production.");
}

const db = new DatabaseSync(path.join(DATA_DIR, "SkillPath.db"));
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'trainer')),
    domain TEXT NOT NULL DEFAULT '',
    profile_json TEXT NOT NULL DEFAULT '{}',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
  CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
  CREATE TABLE IF NOT EXISTS trusted_devices (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label TEXT NOT NULL DEFAULT 'This device',
    expires_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS devices_expiry_idx ON trusted_devices(expires_at);
  CREATE INDEX IF NOT EXISTS devices_user_idx ON trusted_devices(user_id);
  CREATE TABLE IF NOT EXISTS verification_codes (
    email TEXT NOT NULL COLLATE NOCASE,
    purpose TEXT NOT NULL CHECK (purpose IN ('signup', 'login', 'password_reset', 'email_change')),
    code_hash TEXT NOT NULL,
    payload_json TEXT NOT NULL DEFAULT '{}',
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (email, purpose)
  );
  CREATE TABLE IF NOT EXISTS user_data (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    data_key TEXT NOT NULL,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, data_key)
  );
  CREATE TABLE IF NOT EXISTS uploads (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS uploads_user_idx ON uploads(user_id);
  CREATE TABLE IF NOT EXISTS webauthn_credentials (
    credential_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    public_key_pem TEXT NOT NULL,
    alg INTEGER NOT NULL,
    sign_count INTEGER NOT NULL DEFAULT 0,
    label TEXT NOT NULL DEFAULT 'Biometric Passkey',
    transports_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    last_used_at TEXT
  );
  CREATE INDEX IF NOT EXISTS webauthn_user_idx ON webauthn_credentials(user_id);
  CREATE TABLE IF NOT EXISTS webauthn_challenges (
    challenge TEXT PRIMARY KEY,
    user_id TEXT,
    purpose TEXT NOT NULL CHECK (purpose IN ('register', 'login')),
    rp_id TEXT NOT NULL,
    origin TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
`);

const app = express();
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader("X-Request-ID", req.requestId);
  next();
});
app.use(compression());
const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", "data:", "blob:"],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      upgradeInsecureRequests: null,
    },
  },
  crossOriginEmbedderPolicy: false,
};
const defaultSecurityHeaders = helmet(helmetOptions);
const httpsSecurityHeaders = isProduction
  ? helmet({
    ...helmetOptions,
    contentSecurityPolicy: {
      ...helmetOptions.contentSecurityPolicy,
      directives: {
        ...helmetOptions.contentSecurityPolicy.directives,
        upgradeInsecureRequests: [],
      },
    },
  })
  : defaultSecurityHeaders;
app.use((req, res, next) => {
  const securityHeaders = req.secure ? httpsSecurityHeaders : defaultSecurityHeaders;
  securityHeaders(req, res, next);
});
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});
app.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origin = req.get("origin");
    const requestOrigin = `${req.protocol}://${req.get("host")}`;
    if (origin && origin !== appOrigin && origin !== requestOrigin) {
      return apiError(res, 403, "ORIGIN_NOT_ALLOWED", "Request origin is not allowed.");
    }
  }
  next();
});
app.use(express.json({ limit: "256kb" }));

function apiError(res, status, code, message, details) {
  const error = { code, message, requestId: res.getHeader("X-Request-ID") };
  if (details !== undefined) error.details = details;
  return res.status(status).json({ error });
}

function maskEmail(email) {
  const [local = "", domain = ""] = String(email).split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}

function requireCodeDelivery(_req, res, next) {
  if (!isProduction) return next();
  return apiError(res, 503, "CODE_DELIVERY_UNAVAILABLE", "Authentication code delivery is not configured for this environment.");
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => apiError(res, 429, "RATE_LIMITED", "Too many authentication attempts. Try again later."),
});
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => apiError(res, 429, "RATE_LIMITED", "Please wait a moment before sending another coaching message."),
});
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => apiError(res, 429, "RATE_LIMITED", "Too many image uploads. Try again later."),
});
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => apiError(res, 429, "RATE_LIMITED", "Too many changes were submitted. Try again later."),
});

const insertSession = db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)");
const getUserByEmail = db.prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE");
const publicUser = (row) => {
  if (!row) return null;
  let profile = {};
  try { profile = JSON.parse(row.profile_json || "{}"); } catch (_) {}
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    domain: row.domain,
    ...profile,
    joined: row.created_at,
  };
};
const sha = (kind, value) => crypto.createHmac("sha256", kind === "otp" ? otpSecret : sessionSecret).update(value).digest("hex");
const randomToken = () => crypto.randomBytes(32).toString("base64url");
const cleanEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
const validEmail = (value) => /^[^\s@]{1,120}@[^\s@]{1,190}\.[^\s@]{2,50}$/.test(value);
const safeJson = (value, fallback = {}) => {
  try { return JSON.parse(value); } catch (_) { return fallback; }
};

function setAuthCookies(res, userId, existingDeviceToken = "") {
  const now = Date.now();
  const sessionToken = randomToken();
  insertSession.run(sha("session", sessionToken), userId, now + SESSION_MS, now);
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS,
  };
  res.cookie(SESSION_COOKIE, sessionToken, cookieOptions);

  let deviceToken = existingDeviceToken;
  if (deviceToken) {
    const result = db.prepare("UPDATE trusted_devices SET expires_at = ?, last_seen_at = ? WHERE token_hash = ? AND user_id = ?")
      .run(now + SESSION_MS, now, sha("session", deviceToken), userId);
    if (!result.changes) deviceToken = "";
  }
  if (!deviceToken) {
    deviceToken = randomToken();
    db.prepare("INSERT INTO trusted_devices (token_hash, user_id, expires_at, last_seen_at, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(sha("session", deviceToken), userId, now + SESSION_MS, now, now);
  }
  res.cookie(DEVICE_COOKIE, deviceToken, cookieOptions);
}

function issueCode(email, purpose, payload = {}) {
  if (isProduction) {
    const error = new Error("Authentication code delivery is not configured.");
    error.statusCode = 503;
    error.code = "CODE_DELIVERY_UNAVAILABLE";
    error.publicMessage = "Authentication code delivery is not configured for this environment.";
    throw error;
  }
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const now = Date.now();
  db.prepare(`INSERT INTO verification_codes (email, purpose, code_hash, payload_json, attempts, expires_at, created_at)
    VALUES (?, ?, ?, ?, 0, ?, ?)
    ON CONFLICT(email, purpose) DO UPDATE SET code_hash=excluded.code_hash, payload_json=excluded.payload_json,
      attempts=0, expires_at=excluded.expires_at, created_at=excluded.created_at`)
    .run(email, purpose, sha("otp", `${email}:${purpose}:${code}`), JSON.stringify(payload), now + OTP_MS, now);
  console.info(JSON.stringify({
    level: "info",
    event: "development_verification_code_issued",
    purpose,
    email: maskEmail(email),
    code,
    expiresInSeconds: OTP_MS / 1000,
  }));
}

function verifyCode(email, purpose, code) {
  const row = db.prepare("SELECT * FROM verification_codes WHERE email = ? AND purpose = ?").get(email, purpose);
  if (!row || row.expires_at < Date.now() || row.attempts >= 5) return { ok: false };
  const supplied = sha("otp", `${email}:${purpose}:${code}`);
  const expected = Buffer.from(row.code_hash, "hex");
  const actual = Buffer.from(supplied, "hex");
  const ok = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  if (!ok) {
    db.prepare("UPDATE verification_codes SET attempts = attempts + 1 WHERE email = ? AND purpose = ?").run(email, purpose);
    return { ok: false };
  }
  db.prepare("DELETE FROM verification_codes WHERE email = ? AND purpose = ?").run(email, purpose);
  return { ok: true, payload: safeJson(row.payload_json) };
}

function requireAuth(req, res, next) {
  const raw = req.cookies?.[SESSION_COOKIE] || parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!raw) return apiError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
  const session = db.prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?").get(sha("session", raw));
  if (!session || session.expires_at <= Date.now()) {
    if (session) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha("session", raw));
    return apiError(res, 401, "SESSION_EXPIRED", "Your session expired. Sign in again.");
  }
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(session.user_id);
  if (!row) return apiError(res, 401, "ACCOUNT_NOT_FOUND", "Account not found.");
  req.userRow = row;
  req.user = publicUser(row);
  next();
}

function parseCookies(header = "") {
  const out = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try { out[key] = decodeURIComponent(value); } catch (_) { out[key] = value; }
  }
  return out;
}

app.get("/healthz", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ ok: true, service: "skillpath" });
});
app.get("/readyz", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    db.prepare("SELECT 1 AS ready").get();
    res.json({ ok: true, service: "skillpath", database: "ready" });
  } catch (_) {
    res.status(503).json({ ok: false, service: "skillpath", database: "unavailable" });
  }
});
app.get("/api/health", (_req, res) => res.json({ ok: true, service: "skillpath", aiConfigured: Boolean(process.env.OLLAMA_BASE_URL) }));

app.post("/api/auth/signup/request", authLimiter, requireCodeDelivery, async (req, res, next) => {
  try {
    const email = cleanEmail(req.body?.email);
    const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 100) : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const role = req.body?.role === "trainer" ? "trainer" : "learner";
    if (!validEmail(email) || name.length < 2 || name.length > 100 || password.length < 8 || password.length > 200) {
      return apiError(res, 400, "INVALID_INPUT", "Enter a valid email, a name with at least 2 characters, and a password of 8 or more characters.");
    }
    if (getUserByEmail.get(email)) return apiError(res, 409, "EMAIL_TAKEN", "An account already uses this email. Sign in instead.");
    const profile = req.body?.profile && typeof req.body.profile === "object" && !Array.isArray(req.body.profile) ? req.body.profile : {};
    const payload = {
      name,
      role,
      domain: typeof req.body?.domain === "string" ? req.body.domain.slice(0, 160) : "",
      profile: {
        phone: typeof profile.phone === "string" ? profile.phone.slice(0, 50) : "",
        spec: typeof profile.spec === "string" ? profile.spec.slice(0, 160) : "",
        exp: typeof profile.exp === "string" ? profile.exp.slice(0, 80) : "",
        bio: typeof profile.bio === "string" ? profile.bio.slice(0, 1000) : "",
      },
      passwordHash: await bcrypt.hash(password, 12),
    };
    issueCode(email, "signup", payload);
    res.json({ ok: true, codeRequired: true, message: "Enter the six-digit code printed by the SkillPath server." });
  } catch (error) { next(error); }
});

app.post("/api/auth/login", authLimiter, requireCodeDelivery, async (req, res, next) => {
  try {
    const email = cleanEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!validEmail(email) || !password) return apiError(res, 400, "INVALID_INPUT", "Enter your account email and password.");
    const account = getUserByEmail.get(email);
    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      return apiError(res, 401, "INVALID_CREDENTIALS", "The email or password is incorrect.");
    }

    const cookies = parseCookies(req.headers.cookie);
    const deviceToken = cookies[DEVICE_COOKIE] || "";
    const now = Date.now();
    const trusted = deviceToken && db.prepare("SELECT token_hash FROM trusted_devices WHERE token_hash = ? AND user_id = ? AND expires_at > ?")
      .get(sha("session", deviceToken), account.id, now);
    if (trusted) {
      setAuthCookies(res, account.id, deviceToken);
      return res.json({ ok: true, user: publicUser(account), trustedDevice: true });
    }

    issueCode(email, "login");
    res.json({ ok: true, codeRequired: true, email, message: "A six-digit sign-in code was printed by the SkillPath server." });
  } catch (error) { next(error); }
});

app.post("/api/auth/verify-code", authLimiter, requireCodeDelivery, async (req, res, next) => {
  try {
    const email = cleanEmail(req.body?.email);
    const purpose = req.body?.purpose;
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    if (!validEmail(email) || !["signup", "login", "password_reset"].includes(purpose) || !/^\d{6}$/.test(code)) {
      return apiError(res, 400, "INVALID_INPUT", "Enter a valid email address and six-digit code.");
    }
    const checked = verifyCode(email, purpose, code);
    if (!checked.ok) return apiError(res, 400, "INVALID_CODE", "That code is invalid or expired. Request another code and try again.");
    let account;
    if (purpose === "signup") {
      const payload = checked.payload;
      if (getUserByEmail.get(email)) return apiError(res, 409, "EMAIL_TAKEN", "An account already uses this email. Sign in instead.");
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      db.prepare(`INSERT INTO users (id, email, name, role, domain, profile_json, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, email, payload.name, payload.role, payload.domain || "", JSON.stringify(payload.profile || {}), payload.passwordHash, now, now);
      account = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    } else {
      account = getUserByEmail.get(email);
      if (!account) return apiError(res, 400, "ACCOUNT_NOT_FOUND", "No account uses that email.");
      if (purpose === "password_reset") {
        const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
        if (newPassword.length < 8 || newPassword.length > 200) return apiError(res, 400, "INVALID_INPUT", "Use a password with at least 8 characters.");
        const passwordHash = await bcrypt.hash(newPassword, 12);
        db.prepare("DELETE FROM sessions WHERE user_id = ?").run(account.id);
        db.prepare("DELETE FROM trusted_devices WHERE user_id = ?").run(account.id);
        db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(passwordHash, new Date().toISOString(), account.id);
        account = db.prepare("SELECT * FROM users WHERE id = ?").get(account.id);
      }
    }
    const cookies = parseCookies(req.headers.cookie);
    setAuthCookies(res, account.id, cookies[DEVICE_COOKIE] || "");
    res.json({ ok: true, user: publicUser(account) });
  } catch (error) { next(error); }
});

app.post("/api/auth/password/reset/request", authLimiter, requireCodeDelivery, (req, res) => {
  const email = cleanEmail(req.body?.email);
  if (validEmail(email) && getUserByEmail.get(email)) issueCode(email, "password_reset");
  res.json({ ok: true, message: "If an account uses that email, a reset code was printed by the SkillPath server." });
});

app.post("/api/auth/logout", (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE]) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha("session", cookies[SESSION_COOKIE]));
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/" });
  // Keep the 30-day trusted-device cookie so signing back in on this device does not need another code.
  res.json({ ok: true });
});

app.post("/api/auth/logout-other-sessions", requireAuth, (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const current = cookies[SESSION_COOKIE];
  const currentDevice = cookies[DEVICE_COOKIE];
  db.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?")
    .run(req.user.id, current ? sha("session", current) : "");
  db.prepare("DELETE FROM trusted_devices WHERE user_id = ? AND token_hash <> ?")
    .run(req.user.id, currentDevice ? sha("session", currentDevice) : "");
  res.json({ ok: true });
});

function decodeCbor(buffer, startOffset = 0) {
  let offset = startOffset;
  const readUint = (info) => {
    if (info < 24) return info;
    if (info === 24) { const v = buffer[offset]; offset += 1; return v; }
    if (info === 25) { const v = buffer.readUInt16BE(offset); offset += 2; return v; }
    if (info === 26) { const v = buffer.readUInt32BE(offset); offset += 4; return v; }
    if (info === 27) { const v = Number(buffer.readBigUInt64BE(offset)); offset += 8; return v; }
    throw new Error("Unsupported CBOR integer length.");
  };
  const readItem = () => {
    if (offset >= buffer.length) throw new Error("Unexpected end of CBOR data.");
    const byte = buffer[offset++];
    const major = byte >> 5;
    const info = byte & 0x1f;
    if (major === 0) return readUint(info);
    if (major === 1) return -1 - readUint(info);
    if (major === 2) {
      const len = readUint(info);
      const val = buffer.subarray(offset, offset + len);
      offset += len;
      return Buffer.from(val);
    }
    if (major === 3) {
      const len = readUint(info);
      const val = buffer.toString("utf8", offset, offset + len);
      offset += len;
      return val;
    }
    if (major === 4) {
      const len = readUint(info);
      const arr = [];
      for (let i = 0; i < len; i++) arr.push(readItem());
      return arr;
    }
    if (major === 5) {
      const len = readUint(info);
      const map = new Map();
      for (let i = 0; i < len; i++) {
        const key = readItem();
        map.set(key, readItem());
      }
      return map;
    }
    if (major === 7) {
      if (info === 20) return false;
      if (info === 21) return true;
      if (info === 22) return null;
      return undefined;
    }
    throw new Error("Unsupported CBOR major type.");
  };
  const value = readItem();
  return { value, bytesRead: offset - startOffset };
}

function coseKeyToPem(coseMap) {
  const get = (k) => (coseMap instanceof Map ? coseMap.get(k) : coseMap[k]);
  const kty = get(1);
  const alg = get(3);
  if (kty === 2 && alg === -7 && get(-1) === 1) {
    const x = get(-2);
    const y = get(-3);
    if (!Buffer.isBuffer(x) || !Buffer.isBuffer(y)) throw new Error("Invalid EC2 COSE key.");
    const keyObj = crypto.createPublicKey({
      key: { kty: "EC", crv: "P-256", x: x.toString("base64url"), y: y.toString("base64url") },
      format: "jwk",
    });
    return { alg, pem: keyObj.export({ type: "spki", format: "pem" }) };
  }
  if (kty === 2 && alg === -35 && get(-1) === 2) {
    const x = get(-2);
    const y = get(-3);
    if (!Buffer.isBuffer(x) || !Buffer.isBuffer(y)) throw new Error("Invalid EC2 P-384 COSE key.");
    const keyObj = crypto.createPublicKey({
      key: { kty: "EC", crv: "P-384", x: x.toString("base64url"), y: y.toString("base64url") },
      format: "jwk",
    });
    return { alg, pem: keyObj.export({ type: "spki", format: "pem" }) };
  }
  if (kty === 3 && alg === -257) {
    const n = get(-1);
    const e = get(-2);
    if (!Buffer.isBuffer(n) || !Buffer.isBuffer(e)) throw new Error("Invalid RSA COSE key.");
    const keyObj = crypto.createPublicKey({
      key: { kty: "RSA", n: n.toString("base64url"), e: e.toString("base64url") },
      format: "jwk",
    });
    return { alg, pem: keyObj.export({ type: "spki", format: "pem" }) };
  }
  throw new Error("Unsupported passkey algorithm.");
}

function getWebAuthnContext(req) {
  const host = req.hostname;
  const origin = req.get("origin") || `${req.protocol}://${req.get("host")}`;
  const isLocalhost = host === "localhost" || host === "127.0.0.1";
  let parsedOrigin;
  try { parsedOrigin = new URL(origin); } catch (_) { return null; }
  if (!isLocalhost && parsedOrigin.protocol !== "https:") return null;
  if (isProduction && origin !== appOrigin) return null;
  return { rpId: host, origin: parsedOrigin.origin };
}

function parseClientData(clientDataB64) {
  const clientDataBuf = Buffer.from(String(clientDataB64 || ""), "base64url");
  const json = JSON.parse(clientDataBuf.toString("utf8"));
  return { clientDataBuf, json };
}

app.get("/api/auth/passkeys", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT credential_id, label, created_at, last_used_at FROM webauthn_credentials WHERE user_id = ? ORDER BY created_at DESC")
    .all(req.user.id);
  res.json({ passkeys: rows });
});

app.delete("/api/auth/passkeys/:id", requireAuth, writeLimiter, (req, res) => {
  const id = String(req.params.id || "");
  const result = db.prepare("DELETE FROM webauthn_credentials WHERE credential_id = ? AND user_id = ?")
    .run(id, req.user.id);
  if (!result.changes) return apiError(res, 404, "PASSKEY_NOT_FOUND", "Passkey not found.");
  res.json({ ok: true });
});

app.post("/api/auth/passkey/register/options", requireAuth, writeLimiter, (req, res) => {
  const ctx = getWebAuthnContext(req);
  if (!ctx) {
    return apiError(res, 400, "WEBAUTHN_SECURE_CONTEXT_REQUIRED", "Biometric sign-in requires http://localhost or HTTPS.");
  }
  const challenge = crypto.randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO webauthn_challenges (challenge, user_id, purpose, rp_id, origin, expires_at) VALUES (?, ?, 'register', ?, ?, ?)")
    .run(challenge, req.user.id, ctx.rpId, ctx.origin, Date.now() + 5 * 60 * 1000);
  const existing = db.prepare("SELECT credential_id, transports_json FROM webauthn_credentials WHERE user_id = ?").all(req.user.id);
  res.json({
    challenge,
    rp: { name: "SkillPath", id: ctx.rpId },
    user: {
      id: Buffer.from(req.user.id, "utf8").toString("base64url"),
      name: req.user.email,
      displayName: req.user.name,
    },
    pubKeyCredParams: [
      { type: "public-key", alg: -7 },
      { type: "public-key", alg: -257 },
      { type: "public-key", alg: -35 },
    ],
    timeout: 60_000,
    attestation: "none",
    authenticatorSelection: {
      authenticatorAttachment: "platform",
      userVerification: "required",
      residentKey: "preferred",
      requireResidentKey: false,
    },
    excludeCredentials: existing.map((item) => ({
      id: item.credential_id,
      type: "public-key",
      transports: safeJson(item.transports_json, ["internal"]),
    })),
  });
});

app.post("/api/auth/passkey/register/verify", requireAuth, writeLimiter, (req, res) => {
  try {
    const { clientDataBuf, json: clientData } = parseClientData(req.body?.clientDataJSON);
    if (clientData.type !== "webauthn.create") {
      return apiError(res, 400, "INVALID_WEBAUTHN", "Invalid passkey registration type.");
    }
    const challengeRow = db.prepare("SELECT * FROM webauthn_challenges WHERE challenge = ? AND purpose = 'register' AND user_id = ?")
      .get(String(clientData.challenge || ""), req.user.id);
    if (!challengeRow || challengeRow.expires_at < Date.now()) {
      return apiError(res, 400, "INVALID_CHALLENGE", "Passkey registration challenge expired. Try again.");
    }
    db.prepare("DELETE FROM webauthn_challenges WHERE challenge = ?").run(challengeRow.challenge);
    if (clientData.origin !== challengeRow.origin) {
      return apiError(res, 400, "INVALID_ORIGIN", "Passkey origin mismatch.");
    }

    const attBuf = Buffer.from(String(req.body?.attestationObject || ""), "base64url");
    const { value: attObj } = decodeCbor(attBuf);
    const authData = attObj instanceof Map ? attObj.get("authData") : attObj?.authData;
    if (!Buffer.isBuffer(authData) || authData.length < 55) {
      return apiError(res, 400, "INVALID_WEBAUTHN", "Malformed authenticator data.");
    }
    const expectedRpHash = crypto.createHash("sha256").update(challengeRow.rp_id).digest();
    if (!crypto.timingSafeEqual(authData.subarray(0, 32), expectedRpHash)) {
      return apiError(res, 400, "INVALID_RP", "Passkey RP ID mismatch.");
    }
    const flags = authData[32];
    if ((flags & 0x01) === 0 || (flags & 0x40) === 0) {
      return apiError(res, 400, "INVALID_WEBAUTHN", "Authenticator did not attest a credential.");
    }
    const signCount = authData.readUInt32BE(33);
    const credIdLen = authData.readUInt16BE(53);
    const credIdBuf = authData.subarray(55, 55 + credIdLen);
    const credentialId = credIdBuf.toString("base64url");
    const { value: coseKey } = decodeCbor(authData, 55 + credIdLen);
    const { alg, pem } = coseKeyToPem(coseKey);

    const existing = db.prepare("SELECT user_id FROM webauthn_credentials WHERE credential_id = ?").get(credentialId);
    if (existing) {
      return apiError(res, 409, "PASSKEY_EXISTS", "This biometric passkey is already registered.");
    }
    const transports = Array.isArray(req.body?.transports)
      ? req.body.transports.filter((item) => typeof item === "string").slice(0, 8)
      : ["internal"];
    const label = typeof req.body?.label === "string" && req.body.label.trim()
      ? req.body.label.trim().slice(0, 80)
      : "بصمة الجهاز / Face ID";
    db.prepare(`INSERT INTO webauthn_credentials (credential_id, user_id, public_key_pem, alg, sign_count, label, transports_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(credentialId, req.user.id, pem, alg, signCount, label, JSON.stringify(transports), new Date().toISOString());
    res.json({ ok: true, credentialId, label });
  } catch (error) {
    return apiError(res, 400, "INVALID_WEBAUTHN", error.message || "Could not verify biometric passkey.");
  }
});

app.post("/api/auth/passkey/login/options", authLimiter, (req, res) => {
  const ctx = getWebAuthnContext(req);
  if (!ctx) {
    return apiError(res, 400, "WEBAUTHN_SECURE_CONTEXT_REQUIRED", "Biometric sign-in requires http://localhost or HTTPS.");
  }
  const email = cleanEmail(req.body?.email);
  let allowCredentials = [];
  if (email) {
    if (!validEmail(email)) return apiError(res, 400, "INVALID_INPUT", "Enter a valid email address.");
    const account = getUserByEmail.get(email);
    if (account) {
      const creds = db.prepare("SELECT credential_id, transports_json FROM webauthn_credentials WHERE user_id = ?").all(account.id);
      allowCredentials = creds.map((item) => ({
        id: item.credential_id,
        type: "public-key",
        transports: safeJson(item.transports_json, ["internal"]),
      }));
    }
    if (!allowCredentials.length) {
      return apiError(res, 404, "NO_PASSKEY", "No biometric passkey is linked to this account yet. Sign in with password and enable it in Settings.");
    }
  }
  const challenge = crypto.randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO webauthn_challenges (challenge, user_id, purpose, rp_id, origin, expires_at) VALUES (?, NULL, 'login', ?, ?, ?)")
    .run(challenge, ctx.rpId, ctx.origin, Date.now() + 5 * 60 * 1000);
  res.json({
    challenge,
    rpId: ctx.rpId,
    timeout: 60_000,
    userVerification: "required",
    allowCredentials,
  });
});

app.post("/api/auth/passkey/login/verify", authLimiter, (req, res) => {
  try {
    const credentialId = typeof req.body?.id === "string" ? req.body.id : "";
    if (!credentialId) return apiError(res, 400, "INVALID_WEBAUTHN", "Missing passkey credential ID.");
    const { clientDataBuf, json: clientData } = parseClientData(req.body?.clientDataJSON);
    if (clientData.type !== "webauthn.get") {
      return apiError(res, 400, "INVALID_WEBAUTHN", "Invalid passkey assertion type.");
    }
    const challengeRow = db.prepare("SELECT * FROM webauthn_challenges WHERE challenge = ? AND purpose = 'login'")
      .get(String(clientData.challenge || ""));
    if (!challengeRow || challengeRow.expires_at < Date.now()) {
      return apiError(res, 400, "INVALID_CHALLENGE", "Passkey sign-in challenge expired. Try again.");
    }
    db.prepare("DELETE FROM webauthn_challenges WHERE challenge = ?").run(challengeRow.challenge);
    if (clientData.origin !== challengeRow.origin) {
      return apiError(res, 400, "INVALID_ORIGIN", "Passkey origin mismatch.");
    }

    const cred = db.prepare("SELECT * FROM webauthn_credentials WHERE credential_id = ?").get(credentialId);
    if (!cred) return apiError(res, 401, "PASSKEY_NOT_FOUND", "This biometric passkey is not linked to an account.");
    const account = db.prepare("SELECT * FROM users WHERE id = ?").get(cred.user_id);
    if (!account) return apiError(res, 401, "ACCOUNT_NOT_FOUND", "Account not found.");

    const authData = Buffer.from(String(req.body?.authenticatorData || ""), "base64url");
    if (authData.length < 37) return apiError(res, 400, "INVALID_WEBAUTHN", "Malformed authenticator data.");
    const expectedRpHash = crypto.createHash("sha256").update(challengeRow.rp_id).digest();
    if (!crypto.timingSafeEqual(authData.subarray(0, 32), expectedRpHash)) {
      return apiError(res, 400, "INVALID_RP", "Passkey RP ID mismatch.");
    }
    const flags = authData[32];
    if ((flags & 0x01) === 0 || (flags & 0x04) === 0) {
      return apiError(res, 401, "USER_VERIFICATION_REQUIRED", "Biometric verification was not completed.");
    }
    const newSignCount = authData.readUInt32BE(33);
    if ((cred.sign_count > 0 || newSignCount > 0) && newSignCount <= cred.sign_count) {
      return apiError(res, 401, "INVALID_SIGN_COUNT", "Passkey replay counter check failed.");
    }

    const signatureBuf = Buffer.from(String(req.body?.signature || ""), "base64url");
    const clientDataHash = crypto.createHash("sha256").update(clientDataBuf).digest();
    const signedData = Buffer.concat([authData, clientDataHash]);
    const digestAlg = cred.alg === -35 ? "sha384" : "sha256";
    const validSig = crypto.verify(digestAlg, signedData, crypto.createPublicKey(cred.public_key_pem), signatureBuf);
    if (!validSig) return apiError(res, 401, "INVALID_SIGNATURE", "Biometric signature verification failed.");

    db.prepare("UPDATE webauthn_credentials SET sign_count = ?, last_used_at = ? WHERE credential_id = ?")
      .run(newSignCount, new Date().toISOString(), credentialId);
    const cookies = parseCookies(req.headers.cookie);
    setAuthCookies(res, account.id, cookies[DEVICE_COOKIE] || "");
    res.json({ ok: true, user: publicUser(account), passkey: true });
  } catch (error) {
    return apiError(res, 400, "INVALID_WEBAUTHN", error.message || "Biometric sign-in failed.");
  }
});

app.get("/api/me", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT data_key, value_json FROM user_data WHERE user_id = ?").all(req.user.id);
  const data = Object.fromEntries(rows.map((row) => [row.data_key, safeJson(row.value_json, null)]));
  res.json({ user: req.user, data });
});

app.patch("/api/me/profile", requireAuth, writeLimiter, (req, res) => {
  const current = req.user;
  const allowed = ["name", "email", "domain", "bio", "phone", "phoneCode"];
  const updates = {};
  for (const key of allowed) {
    if (typeof req.body?.[key] === "string") updates[key] = req.body[key].trim().slice(0, key === "bio" ? 1000 : 160);
  }
  if (updates.name && updates.name.length < 2) return apiError(res, 400, "INVALID_INPUT", "Name must contain at least two characters.");
  if (updates.email && !validEmail(cleanEmail(updates.email))) return apiError(res, 400, "INVALID_INPUT", "Enter a valid email address.");
  const email = updates.email ? cleanEmail(updates.email) : current.email;
  if (email !== current.email) return apiError(res, 409, "EMAIL_VERIFICATION_REQUIRED", "Verify the new email address before changing your sign-in email.");
  const existing = getUserByEmail.get(email);
  if (existing && existing.id !== current.id) return apiError(res, 409, "EMAIL_TAKEN", "That email is already in use.");
  const profile = { ...safeJson(req.userRow.profile_json), ...updates };
  for (const key of ["name", "email", "domain"]) delete profile[key];
  db.prepare("UPDATE users SET name = ?, email = ?, domain = ?, profile_json = ?, updated_at = ? WHERE id = ?")
    .run(updates.name || current.name, email, updates.domain ?? current.domain, JSON.stringify(profile), new Date().toISOString(), current.id);
  res.json({ user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(current.id)) });
});

app.post("/api/me/email/change/request", requireAuth, authLimiter, requireCodeDelivery, (req, res) => {
  const email = cleanEmail(req.body?.email);
  if (!validEmail(email)) return apiError(res, 400, "INVALID_INPUT", "Enter a valid email address.");
  if (email === req.user.email) return apiError(res, 400, "EMAIL_UNCHANGED", "That is already your sign-in email.");
  if (getUserByEmail.get(email)) return apiError(res, 409, "EMAIL_TAKEN", "That email is already in use.");
  issueCode(email, "email_change", { userId: req.user.id });
  res.json({ ok: true, message: "A six-digit email change code was printed by the SkillPath server." });
});

app.post("/api/me/email/change/verify", requireAuth, authLimiter, requireCodeDelivery, (req, res) => {
  const email = cleanEmail(req.body?.email);
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!validEmail(email) || !/^\d{6}$/.test(code)) return apiError(res, 400, "INVALID_INPUT", "Enter a valid email address and six-digit code.");
  const verified = verifyCode(email, "email_change", code);
  if (!verified.ok || verified.payload.userId !== req.user.id) return apiError(res, 400, "INVALID_CODE", "That code is invalid or expired. Request another code and try again.");
  const existing = getUserByEmail.get(email);
  if (existing && existing.id !== req.user.id) return apiError(res, 409, "EMAIL_TAKEN", "That email is already in use.");
  db.prepare("UPDATE users SET email = ?, updated_at = ? WHERE id = ?")
    .run(email, new Date().toISOString(), req.user.id);
  res.json({ user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id)) });
});

app.put("/api/me/data", requireAuth, writeLimiter, (req, res) => {
  const key = req.body?.key;
  if (!DATA_KEYS.has(key)) return apiError(res, 400, "INVALID_INPUT", "That data key is not supported.");
  let value;
  try { value = JSON.stringify(req.body.value); } catch (_) { return apiError(res, 400, "INVALID_INPUT", "Data must be valid JSON."); }
  if (value === undefined || Buffer.byteLength(value) > 200_000) return apiError(res, 413, "PAYLOAD_TOO_LARGE", "Data is empty or too large.");
  db.prepare(`INSERT INTO user_data (user_id, data_key, value_json, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, data_key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at`)
    .run(req.user.id, key, value, new Date().toISOString());
  res.json({ ok: true });
});

const imageStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, UPLOAD_DIR),
  filename: (_req, file, callback) => {
    const ext = ({ "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" })[file.mimetype];
    callback(null, `${crypto.randomUUID()}${ext || ".bin"}`);
  },
});
const imageUpload = multer({
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => callback(null, ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype)),
});
app.post("/api/me/avatar", requireAuth, writeLimiter, uploadLimiter, imageUpload.single("avatar"), (req, res) => {
  if (!req.file) return apiError(res, 400, "INVALID_UPLOAD", "Choose a JPG, PNG, WebP, or GIF image under 5 MB.");
  const descriptor = fs.openSync(req.file.path, "r");
  const header = Buffer.alloc(12);
  fs.readSync(descriptor, header, 0, header.length, 0);
  fs.closeSync(descriptor);
  const validImage = req.file.mimetype === "image/jpeg"
    ? header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
    : req.file.mimetype === "image/png"
      ? header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      : req.file.mimetype === "image/gif"
        ? ["GIF87a", "GIF89a"].includes(header.toString("ascii", 0, 6))
        : req.file.mimetype === "image/webp"
          ? header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP"
          : false;
  if (!validImage) {
    fs.unlinkSync(req.file.path);
    return apiError(res, 400, "INVALID_UPLOAD", "The uploaded file is not a valid image.");
  }
  const url = `/uploads/${req.file.filename}`;
  const profile = { ...safeJson(req.userRow.profile_json), avatarUrl: url };
  db.prepare("UPDATE users SET profile_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(profile), new Date().toISOString(), req.user.id);
  db.prepare("INSERT INTO uploads (id, user_id, filename, mime_type, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(crypto.randomUUID(), req.user.id, req.file.filename, req.file.mimetype, new Date().toISOString());
  res.json({ avatarUrl: url });
});

app.post("/api/ai/chat", requireAuth, aiLimiter, async (req, res, next) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 8000) return apiError(res, 400, "INVALID_INPUT", "Write a message up to 8,000 characters.");
  const baseUrl = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/+$/, "");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  try {
    const headers = { "Content-Type": "application/json" };
    if (process.env.OLLAMA_API_KEY) headers.Authorization = `Bearer ${process.env.OLLAMA_API_KEY}`;
    const result = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || "llama3.2",
        messages: [
          { role: "system", content: "You are SkillPath's practical learning coach. Help the learner apply the Seven Habits through clear, supportive, concise guidance. Reply in the language used by the learner." },
          { role: "user", content: message },
        ],
        stream: false,
      }),
    });
    if (!result.ok) return apiError(res, 502, "AI_SERVICE_ERROR", "The local Ollama service returned an error.");
    const body = await result.json();
    const reply = body.choices?.[0]?.message?.content;
    if (typeof reply !== "string") return apiError(res, 502, "AI_EMPTY_RESPONSE", "Ollama returned an empty response.");
    res.json({ reply });
  } catch (error) {
    if (error.name === "AbortError") return apiError(res, 504, "AI_TIMEOUT", "The local Ollama request timed out.");
    next(error);
  } finally { clearTimeout(timeout); }
});

app.get("/", (_req, res) => res.redirect(302, "/Pages/home.html"));
app.get("/robots.txt", (_req, res) => {
  res.type("text/plain").send([
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /uploads/",
    `Sitemap: ${appOrigin}/sitemap.xml`,
  ].join("\n"));
});
app.get("/sitemap.xml", (_req, res) => {
  const publicPages = ["home", "catalog", "trainers", "how", "pricing", "contact"];
  const urls = publicPages.map((page) => `<url><loc>${appOrigin}/Pages/${page}.html</loc></url>`).join("");
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
});
app.get("/uploads/:filename", requireAuth, (req, res) => {
  const filename = req.params.filename;
  if (!/^[0-9a-f-]{36}\.(?:jpg|png|webp|gif)$/i.test(filename)) {
    return apiError(res, 404, "UPLOAD_NOT_FOUND", "That image could not be found.");
  }
  const upload = db.prepare("SELECT mime_type FROM uploads WHERE user_id = ? AND filename = ?")
    .get(req.user.id, filename);
  if (!upload) return apiError(res, 404, "UPLOAD_NOT_FOUND", "That image could not be found.");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.sendFile(filename, {
    root: UPLOAD_DIR,
    dotfiles: "deny",
    headers: { "Content-Type": upload.mime_type },
  }, (error) => {
    if (error && !res.headersSent) apiError(res, 404, "UPLOAD_NOT_FOUND", "That image could not be found.");
  });
});
app.use(async (req, res, next) => {
  if (!isProduction || req.method !== "GET" || path.extname(req.path).toLowerCase() !== ".html") return next();
  let filePath;
  try { filePath = path.resolve(FRONTEND_DIR, `.${decodeURIComponent(req.path)}`); } catch (_) { return next(); }
  if (!filePath.startsWith(`${FRONTEND_DIR}${path.sep}`)) return next();
  try {
    let html = await fs.promises.readFile(filePath, "utf8");
    if (!/rel=["']canonical["']/i.test(html)) {
      const canonical = `${appOrigin}${req.path}`;
      html = html.replace(/<\/head>/i, `  <link rel="canonical" href="${canonical}" />\n</head>`);
    }
    res.setHeader("Cache-Control", "no-cache");
    res.type("html").send(html);
  } catch (error) {
    if (error.code === "ENOENT") return next();
    next(error);
  }
});
app.use(express.static(FRONTEND_DIR, {
  index: "index.html",
  dotfiles: "deny",
  etag: true,
  maxAge: isProduction ? "1h" : 0,
  setHeaders(res, filePath) {
    if (filePath.endsWith(".html")) res.setHeader("Cache-Control", "no-cache");
  },
}));
app.use("/api", (_req, res) => apiError(res, 404, "ROUTE_NOT_FOUND", "API route not found."));
app.use((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") return apiError(res, 404, "ROUTE_NOT_FOUND", "That page could not be found.");
  if (path.extname(req.path) || !req.accepts("html")) return res.status(404).type("text/plain").send("Not found");
  res.setHeader("Cache-Control", "no-cache");
  res.status(404).sendFile(path.join(FRONTEND_DIR, "Pages", "404.html"));
});
app.use((error, req, res, _next) => {
  if (error instanceof multer.MulterError) {
    return apiError(res, 400, "INVALID_UPLOAD", error.code === "LIMIT_FILE_SIZE" ? "Images must be 5 MB or smaller." : "The image upload could not be accepted.");
  }
  const requestedStatus = error.statusCode || error.status;
  const status = Number.isInteger(requestedStatus) && requestedStatus >= 400 && requestedStatus < 600
    ? requestedStatus
    : 500;
  console.error(JSON.stringify({
    level: status >= 500 ? "error" : "warn",
    event: "request_failed",
    requestId: req.requestId,
    method: req.method,
    path: req.path,
    status,
    errorType: error.name || "Error",
    errorCode: error.code || undefined,
  }));
  const code = error.code === "CODE_DELIVERY_UNAVAILABLE"
    ? error.code
    : error.type === "entity.parse.failed"
      ? "INVALID_JSON"
      : status === 413
        ? "PAYLOAD_TOO_LARGE"
        : status === 503
          ? "SERVICE_UNAVAILABLE"
          : status >= 500
            ? "INTERNAL_ERROR"
            : "INVALID_REQUEST";
  const message = error.publicMessage || (status >= 500
    ? "The server could not complete that request."
    : "The request could not be accepted.");
  apiError(res, status, code, message);
});

const cleanup = setInterval(() => {
  const now = Date.now();
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  db.prepare("DELETE FROM trusted_devices WHERE expires_at <= ?").run(now);
  db.prepare("DELETE FROM verification_codes WHERE expires_at <= ?").run(now);
  db.prepare("DELETE FROM webauthn_challenges WHERE expires_at <= ?").run(now);
}, 60 * 60 * 1000);
cleanup.unref();

app.listen(port, host, () => {
  const networkUrls = [];
  if (!isProduction && (host === "0.0.0.0" || host === "::")) {
    for (const addresses of Object.values(os.networkInterfaces())) {
      for (const address of addresses || []) {
        if (address.family === "IPv4" && !address.internal) {
          networkUrls.push(`http://${address.address}:${port}`);
        }
      }
    }
  }

  console.info(JSON.stringify({
    level: "info",
    event: "server_started",
    host,
    port,
    environment: isProduction ? "production" : "development",
    networkUrls,
  }));
  for (const url of new Set(networkUrls)) {
    console.info(`Open this address on another device on the same network: ${url}`);
  }
});

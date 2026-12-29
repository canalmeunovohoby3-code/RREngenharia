import crypto from "node:crypto";

export const SESSION_COOKIE = "rr_admin_session";
const DEFAULT_SESSION_HOURS = 8;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_MAXMEM = 128 * 1024 * 1024;

function encodeB64Url(input) {
  return Buffer.from(input).toString("base64url");
}

export function getAuthConfig() {
  const hours = Number.parseInt(process.env.ADMIN_SESSION_HOURS || "", 10);
  return {
    username: String(process.env.ADMIN_USERNAME || "").trim(),
    passwordHash: String(process.env.ADMIN_PASSWORD_HASH || "").trim(),
    sessionSecret: String(process.env.SESSION_SECRET || ""),
    sessionHours: Number.isFinite(hours) ? Math.min(Math.max(hours, 1), 72) : DEFAULT_SESSION_HOURS
  };
}

export function isAuthConfigured() {
  const config = getAuthConfig();
  return Boolean(
    config.username &&
    config.passwordHash.startsWith("scrypt$") &&
    config.sessionSecret &&
    config.sessionSecret.length >= 32
  );
}

export async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("A senha deve ter pelo menos 8 caracteres.");
  }
  const salt = crypto.randomBytes(16);
  const derived = await new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      64,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: SCRYPT_MAXMEM },
      (error, key) => (error ? reject(error) : resolve(key))
    );
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${encodeB64Url(salt)}$${encodeB64Url(derived)}`;
}

export async function verifyPassword(password, storedHash) {
  try {
    const parts = String(storedHash || "").split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;
    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (!Number.isInteger(N) || N < 1024 || N > 1048576) return false;
    if (!Number.isInteger(r) || r < 1 || r > 32) return false;
    if (!Number.isInteger(p) || p < 1 || p > 16) return false;
    const salt = Buffer.from(parts[4], "base64url");
    const expected = Buffer.from(parts[5], "base64url");
    if (!salt.length || expected.length < 16) return false;
    const derived = await new Promise((resolve, reject) => {
      crypto.scrypt(
        String(password),
        salt,
        expected.length,
        { N, r, p, maxmem: SCRYPT_MAXMEM },
        (error, key) => (error ? reject(error) : resolve(key))
      );
    });
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function safeEqualText(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function signPayload(payloadPart, secret) {
  return crypto.createHmac("sha256", secret).update(payloadPart).digest("base64url");
}

export function createSessionToken(username, config = getAuthConfig()) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: username,
    iat: now,
    exp: now + Math.round(config.sessionHours * 3600)
  };
  const payloadPart = encodeB64Url(JSON.stringify(payload));
  const signature = signPayload(payloadPart, config.sessionSecret);
  return {
    token: `${payloadPart}.${signature}`,
    maxAgeSeconds: Math.round(config.sessionHours * 3600),
    payload
  };
}

export function verifySessionToken(token, config = getAuthConfig()) {
  if (!token || typeof token !== "string" || !config.sessionSecret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadPart, signature] = parts;
  const expected = signPayload(payloadPart, config.sessionSecret);
  const sigBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    const now = Math.floor(Date.now() / 1000);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= now) return null;
    if (!payload.sub || !config.username || !safeEqualText(payload.sub, config.username)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(header) {
  const cookies = {};
  String(header || "")
    .split(";")
    .forEach(function (pair) {
      const index = pair.indexOf("=");
      if (index === -1) return;
      const key = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (!key) return;
      try {
        cookies[key] = decodeURIComponent(value);
      } catch {
        cookies[key] = value;
      }
    });
  return cookies;
}

export function getSession(request) {
  const cookies = parseCookies(request.headers && request.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE]);
}

function isSecureRequest(request) {
  const proto = String(
    (request.headers && (request.headers["x-forwarded-proto"] || request.headers["x-forwarded-protocol"])) || ""
  ).split(",")[0].trim();
  if (proto === "https") return true;
  return process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview";
}

export function setSessionCookie(request, response, token, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isSecureRequest(request)) parts.push("Secure");
  response.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(request, response) {
  const parts = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT"
  ];
  if (isSecureRequest(request)) parts.push("Secure");
  response.setHeader("Set-Cookie", parts.join("; "));
}

export function sendJson(response, status, payload, extraHeaders = {}) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  Object.keys(extraHeaders).forEach(function (key) {
    response.setHeader(key, extraHeaders[key]);
  });
  response.end(JSON.stringify(payload));
}

export function requireSession(request, response) {
  const session = getSession(request);
  if (!session) {
    sendJson(response, 401, { error: "Não autorizado. Faça login novamente." });
    return null;
  }
  return session;
}

export function isSameOrigin(request) {
  const origin = request.headers && request.headers.origin;
  if (!origin) return true;
  const host = String(
    (request.headers && (request.headers["x-forwarded-host"] || request.headers.host)) || ""
  ).split(",")[0].trim();
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function readJsonBody(request) {
  if (request.body !== undefined && request.body !== null) {
    if (typeof request.body === "object" && !Buffer.isBuffer(request.body)) {
      return request.body;
    }
    if (Buffer.isBuffer(request.body)) {
      const text = request.body.toString("utf8");
      return text ? JSON.parse(text) : {};
    }
    if (typeof request.body === "string") {
      return request.body ? JSON.parse(request.body) : {};
    }
  }
  const raw = await new Promise(function (resolve, reject) {
    let data = "";
    request.on("data", function (chunk) {
      data += chunk;
      if (data.length > 1024 * 1024) {
        reject(new Error("Payload muito grande."));
        request.destroy();
      }
    });
    request.on("end", function () { resolve(data); });
    request.on("error", reject);
  });
  if (!raw) return {};
  return JSON.parse(raw);
}

export function getClientIp(request) {
  const forwarded = request.headers && request.headers["x-forwarded-for"];
  if (forwarded) return String(forwarded).split(",")[0].trim();
  const realIp = request.headers && request.headers["x-real-ip"];
  if (realIp) return String(realIp).trim();
  if (request.socket && request.socket.remoteAddress) return request.socket.remoteAddress;
  return "unknown";
}

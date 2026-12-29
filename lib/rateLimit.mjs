const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const MAX_ENTRIES = 5000;

const attempts = new Map();

function prune(now) {
  if (attempts.size <= MAX_ENTRIES) return;
  for (const [key, entry] of attempts) {
    if (entry.blockedUntil && entry.blockedUntil <= now) attempts.delete(key);
    else if (!entry.blockedUntil && now - entry.windowStart > WINDOW_MS) attempts.delete(key);
    if (attempts.size <= MAX_ENTRIES / 2) break;
  }
}

function getEntry(ip, now) {
  const key = String(ip || "unknown");
  let entry = attempts.get(key);
  if (!entry) {
    entry = { count: 0, windowStart: now, blockedUntil: 0 };
    attempts.set(key, entry);
  }
  if (entry.blockedUntil && entry.blockedUntil <= now) {
    entry.blockedUntil = 0;
    entry.count = 0;
    entry.windowStart = now;
  }
  if (!entry.blockedUntil && now - entry.windowStart > WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
  }
  return entry;
}

export function checkLoginLimit(ip) {
  const now = Date.now();
  prune(now);
  const entry = getEntry(ip, now);
  if (entry.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)),
      remaining: 0
    };
  }
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, MAX_FAILURES - entry.count)
  };
}

export function registerLoginFailure(ip) {
  const now = Date.now();
  const entry = getEntry(ip, now);
  entry.count += 1;
  if (entry.count >= MAX_FAILURES) {
    entry.blockedUntil = now + BLOCK_MS;
  }
  return { blocked: entry.blockedUntil > now, remaining: Math.max(0, MAX_FAILURES - entry.count) };
}

export function clearLoginFailures(ip) {
  attempts.delete(String(ip || "unknown"));
}

export function resetLoginLimits() {
  attempts.clear();
}

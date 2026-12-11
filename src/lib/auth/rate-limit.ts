type Attempt = {
  failures: number;
  resetAt: number;
};

const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 6;

const globalForLimiter = globalThis as unknown as {
  kbLoginAttempts?: Map<string, Attempt>;
};

const attempts =
  globalForLimiter.kbLoginAttempts ??
  (globalForLimiter.kbLoginAttempts = new Map<string, Attempt>());

function cleanup(now: number) {
  if (attempts.size < 500) return;
  for (const [key, attempt] of attempts) {
    if (attempt.resetAt <= now) attempts.delete(key);
  }
}

export function loginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
} {
  const now = Date.now();
  cleanup(now);
  const attempt = attempts.get(key);

  if (!attempt || attempt.resetAt <= now) {
    return { allowed: true, retryAfterSeconds: 0, remaining: MAX_FAILURES };
  }

  if (attempt.failures >= MAX_FAILURES) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((attempt.resetAt - now) / 1000),
      remaining: 0,
    };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: MAX_FAILURES - attempt.failures,
  };
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  const existing = attempts.get(key);

  if (!existing || existing.resetAt <= now) {
    attempts.set(key, { failures: 1, resetAt: now + WINDOW_MS });
    return;
  }

  existing.failures += 1;
}

export function clearLoginFailures(key: string) {
  attempts.delete(key);
}

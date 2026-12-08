export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  consume(key: string, nowMs?: number): RateLimitResult;
  reset(key: string): void;
}

export interface InMemoryRateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  maxTrackedKeys?: number;
}

const DEFAULT_MAX_TRACKED_KEYS = 10_000;

/**
 * Creates a bounded sliding-window in-memory rate limiter for single-instance protection.
 */
export function createInMemoryRateLimiter(options: InMemoryRateLimiterOptions): RateLimiter {
  const hits = new Map<string, number[]>();
  const maxTrackedKeys = Math.max(1, options.maxTrackedKeys ?? DEFAULT_MAX_TRACKED_KEYS);

  function pruneExpired(nowMs: number) {
    const windowStart = nowMs - options.windowMs;
    for (const [entryKey, timestamps] of hits) {
      const active = timestamps.filter((timestamp) => timestamp > windowStart);
      if (active.length === 0) {
        hits.delete(entryKey);
      } else {
        hits.set(entryKey, active);
      }
    }
  }

  return {
    consume(key: string, nowMs = Date.now()): RateLimitResult {
      if (!hits.has(key) && hits.size >= maxTrackedKeys) {
        pruneExpired(nowMs);
        while (hits.size >= maxTrackedKeys) {
          const oldestKey = hits.keys().next().value;
          if (!oldestKey) {
            break;
          }
          hits.delete(oldestKey);
        }
      }

      const windowStart = nowMs - options.windowMs;
      const existing = hits.get(key) ?? [];
      const active = existing.filter((timestamp) => timestamp > windowStart);

      if (active.length >= options.maxRequests) {
        hits.set(key, active);
        const oldestActive = active[0] ?? nowMs;
        const retryAfterMs = Math.max(1000, oldestActive + options.windowMs - nowMs);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
      }

      active.push(nowMs);
      hits.set(key, active);

      return {
        allowed: true,
        remaining: Math.max(0, options.maxRequests - active.length),
        retryAfterSeconds: 0,
      };
    },
    reset(key: string): void {
      hits.delete(key);
    },
  };
}

/**
 * Extracts a normalized client IP label, prioritizing trusted edge headers before X-Forwarded-For.
 */
export function getClientIp(request: Request): string {
  const trustedIp =
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-real-ip")?.trim();
  if (trustedIp) {
    return trustedIp.slice(0, 64);
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first.slice(0, 64);
    }
  }
  return "unknown";
}

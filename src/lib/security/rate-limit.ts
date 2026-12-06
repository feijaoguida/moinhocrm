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
}

/**
 * Creates a sliding-window in-memory rate limiter for single-instance protection.
 */
export function createInMemoryRateLimiter(options: InMemoryRateLimiterOptions): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    consume(key: string, nowMs = Date.now()): RateLimitResult {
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
 * Extracts a normalized client IP label from standard proxy headers without trusting spoofed arrays.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first.slice(0, 64);
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp.slice(0, 64);
  }
  return "unknown";
}

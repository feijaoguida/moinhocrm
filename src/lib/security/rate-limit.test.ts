import { describe, expect, it } from "vitest";
import { createInMemoryRateLimiter } from "@/lib/security/rate-limit";

describe("createInMemoryRateLimiter", () => {
  it("allows requests within the window and blocks when exceeded", () => {
    const limiter = createInMemoryRateLimiter({ windowMs: 60_000, maxRequests: 2 });
    const t0 = 1_000_000;

    expect(limiter.consume("ip:a", t0)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(limiter.consume("ip:a", t0 + 100)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });

    const blocked = limiter.consume("ip:a", t0 + 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different key remains unaffected
    expect(limiter.consume("ip:b", t0 + 200).allowed).toBe(true);

    // Window expiry allows again
    expect(limiter.consume("ip:a", t0 + 61_000).allowed).toBe(true);

    // Reset clears counter
    limiter.reset("ip:a");
    expect(limiter.consume("ip:a", t0 + 61_100).remaining).toBe(1);
  });
});

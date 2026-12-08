import { describe, expect, it } from "vitest";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";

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

  it("prunes expired keys and evicts oldest keys when maxTrackedKeys is reached", () => {
    const limiter = createInMemoryRateLimiter({
      windowMs: 60_000,
      maxRequests: 1,
      maxTrackedKeys: 2,
    });
    const t0 = 2_000_000;

    expect(limiter.consume("k1", t0).allowed).toBe(true);
    expect(limiter.consume("k2", t0 + 10).allowed).toBe(true);
    // Evicts oldest key (k1) when k3 is inserted within same window
    expect(limiter.consume("k3", t0 + 20).allowed).toBe(true);
    // k1 was evicted, so it is allowed again without hitting Memory unbounded growth
    expect(limiter.consume("k1", t0 + 30).allowed).toBe(true);
  });
});

describe("getClientIp", () => {
  it("prioritizes trusted edge headers over x-forwarded-for", () => {
    const req = new Request("https://rkspace.com.br", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 5.6.7.8",
        "x-real-ip": "9.9.9.9",
        "x-vercel-forwarded-for": "198.51.100.10",
      },
    });
    expect(getClientIp(req)).toBe("198.51.100.10");

    const cfReq = new Request("https://rkspace.com.br", {
      headers: {
        "x-forwarded-for": "1.2.3.4",
        "cf-connecting-ip": "203.0.113.5",
      },
    });
    expect(getClientIp(cfReq)).toBe("203.0.113.5");
  });

  it("falls back to x-forwarded-for when trusted headers are absent", () => {
    const req = new Request("https://rkspace.com.br", {
      headers: {
        "x-forwarded-for": "192.0.2.1, 10.0.0.1",
      },
    });
    expect(getClientIp(req)).toBe("192.0.2.1");
  });
});

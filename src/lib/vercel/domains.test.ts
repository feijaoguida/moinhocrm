import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildDefaultDnsRecords,
  isApexHostname,
  registerDomainInVercel,
  removeDomainFromVercel,
  verifyDomainInVercel,
} from "@/lib/vercel/domains";

describe("vercel domains adapter", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("detects apex vs subdomain hostnames including .com.br", () => {
    expect(isApexHostname("empresa1.com.br")).toBe(true);
    expect(isApexHostname("empresa1.ind.br")).toBe(true);
    expect(isApexHostname("www.empresa1.com.br")).toBe(false);
    expect(isApexHostname("loja.empresa1.com.br")).toBe(false);
    expect(isApexHostname("empresa1.com")).toBe(true);
    expect(isApexHostname("www.empresa1.com")).toBe(false);

    expect(buildDefaultDnsRecords("empresa1.com.br")).toEqual([
      { type: "A", name: "@", value: "76.76.21.21", purpose: "routing" },
    ]);
    expect(buildDefaultDnsRecords("www.empresa1.com.br")).toEqual([
      { type: "CNAME", name: "www", value: "cname.vercel-dns.com", purpose: "routing" },
    ]);
  });

  it("simulates registration, verification, and removal cleanly in mock mode", async () => {
    process.env.VERCEL_DOMAINS_MODE = "mock";

    const reg = await registerDomainInVercel("empresa1.com.br");
    expect(reg.provider).toBe("mock");
    expect(reg.verified).toBe(false);
    expect(reg.dnsRecords[0]?.type).toBe("A");

    const ver = await verifyDomainInVercel("empresa1.com.br");
    expect(ver.provider).toBe("mock");
    expect(ver.verified).toBe(true);
    expect(ver.misconfigured).toBe(false);

    await expect(removeDomainFromVercel("empresa1.com.br")).resolves.toBeUndefined();
  });

  it("calls Vercel REST API in live mode and merges DNS records", async () => {
    process.env.VERCEL_DOMAINS_MODE = "live";
    process.env.VERCEL_API_TOKEN = "tok_test";
    process.env.VERCEL_PROJECT_ID = "prj_test";
    process.env.VERCEL_TEAM_ID = "team_test";

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            name: "empresa1.com.br",
            verified: false,
            verification: [
              {
                type: "TXT",
                domain: "_vercel.empresa1.com.br",
                value: "vc-domain-verify=abc123",
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            misconfigured: true,
            recommendedIPv4: [{ rank: 1, value: ["76.76.21.21"] }],
          }),
          { status: 200 },
        ),
      );

    const result = await registerDomainInVercel("empresa1.com.br");
    expect(result.provider).toBe("vercel");
    expect(result.verified).toBe(false);
    expect(result.misconfigured).toBe(true);
    expect(result.dnsRecords).toEqual([
      { type: "A", name: "@", value: "76.76.21.21", purpose: "routing" },
      {
        type: "TXT",
        name: "_vercel.empresa1.com.br",
        value: "vc-domain-verify=abc123",
        purpose: "verification",
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

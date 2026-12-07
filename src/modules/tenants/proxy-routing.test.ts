import { describe, expect, it } from "vitest";
import {
  decideProxyRouting,
  extractPrimaryHostHeader,
  extractSubdomainSlug,
  isRootPlatformHost,
  type ProxyRoutingEnv,
} from "@/modules/tenants/proxy-routing";
import {
  buildTenantAccessUrls,
  isReservedTenantSlug,
  withBasePath,
} from "@/modules/tenants/reserved-slugs";

const LOCAL_ENV: ProxyRoutingEnv = {
  NODE_ENV: "development",
  APP_ENV: "local",
  APP_URL: "http://localhost:3000",
  APP_ROOT_DOMAIN: "localhost",
  DEFAULT_TENANT_HOST: "localhost",
};

const PROD_VERCEL_ENV: ProxyRoutingEnv = {
  NODE_ENV: "production",
  APP_ENV: "production",
  APP_URL: "https://moinhocrm.vercel.app",
  APP_ROOT_DOMAIN: "moinhocrm.vercel.app",
  DEFAULT_TENANT_HOST: "moinhocrm.vercel.app",
};

const PROD_SAAS_ENV: ProxyRoutingEnv = {
  NODE_ENV: "production",
  APP_ENV: "production",
  APP_URL: "https://sistemasaas.com.br",
  APP_ROOT_DOMAIN: "sistemasaas.com.br",
  DEFAULT_TENANT_HOST: "sistemasaas.com.br",
};

describe("proxy-routing and reserved-slugs", () => {
  it("prioritizes x-forwarded-host over host", () => {
    const headers = new Headers({
      host: "internal.vercel.internal",
      "x-forwarded-host": "empresa1.com.br, proxy.local",
    });
    expect(extractPrimaryHostHeader(headers)).toBe("empresa1.com.br");
  });

  it("identifies root platform hosts across local and production environments", () => {
    expect(isRootPlatformHost("localhost:3000", LOCAL_ENV)).toBe(true);
    expect(isRootPlatformHost("127.0.0.1:3000", LOCAL_ENV)).toBe(true);
    expect(isRootPlatformHost("empresa1.localhost:3000", LOCAL_ENV)).toBe(false);

    expect(isRootPlatformHost("moinhocrm.vercel.app", PROD_VERCEL_ENV)).toBe(true);
    expect(isRootPlatformHost("empresa1.com.br", PROD_VERCEL_ENV)).toBe(false);

    // Works on *.vercel.app even when APP_URL/DEFAULT_TENANT_HOST still hold localhost defaults
    const defaultProdEnv: ProxyRoutingEnv = {
      NODE_ENV: "production",
      APP_ENV: "local",
      APP_URL: "http://localhost:3000",
      APP_ROOT_DOMAIN: undefined,
      DEFAULT_TENANT_HOST: "localhost",
    };
    expect(isRootPlatformHost("moinhocrm.vercel.app", defaultProdEnv)).toBe(true);
    expect(isRootPlatformHost("moinhocrm-homolog.vercel.app", defaultProdEnv)).toBe(true);
  });

  it("extracts subdomain slugs for .localhost and custom SaaS root domains, ignoring .vercel.app and reserved names", () => {
    expect(extractSubdomainSlug("empresa1.localhost:3000", LOCAL_ENV)).toBe("empresa1");
    expect(extractSubdomainSlug("www.localhost:3000", LOCAL_ENV)).toBeNull();
    expect(extractSubdomainSlug("admin.localhost:3000", LOCAL_ENV)).toBeNull();
    expect(extractSubdomainSlug("a.b.localhost:3000", LOCAL_ENV)).toBeNull();

    expect(extractSubdomainSlug("empresa1.sistemasaas.com.br", PROD_SAAS_ENV)).toBe("empresa1");
    expect(extractSubdomainSlug("backoffice.sistemasaas.com.br", PROD_SAAS_ENV)).toBeNull();
    expect(extractSubdomainSlug("empresa1.moinhocrm.vercel.app", PROD_VERCEL_ENV)).toBeNull();
  });

  it("validates reserved slugs and prefixes basePath safely", () => {
    expect(isReservedTenantSlug("admin")).toBe(true);
    expect(isReservedTenantSlug("BACKOFFICE")).toBe(true);
    expect(isReservedTenantSlug("equipamentos")).toBe(true);
    expect(isReservedTenantSlug("empresa-nova")).toBe(false);

    expect(withBasePath("", "/equipamentos")).toBe("/equipamentos");
    expect(withBasePath("/empresa1", "/")).toBe("/empresa1");
    expect(withBasePath("/empresa1", "/equipamentos")).toBe("/empresa1/equipamentos");
    expect(withBasePath("/empresa1", "/empresa1/contato")).toBe("/empresa1/contato");
    expect(withBasePath("/empresa1", "/images/moinho/logo.webp")).toBe("/images/moinho/logo.webp");
    expect(withBasePath("/empresa1", "https://wa.me/5511999999999")).toBe(
      "https://wa.me/5511999999999",
    );
  });

  it("builds tenant access URLs properly for vercel.app, localhost, and custom SaaS root", () => {
    expect(
      buildTenantAccessUrls({
        slug: "empresa1",
        appUrl: "http://localhost:3000",
        rootDomain: "localhost",
      }),
    ).toEqual({
      pathUrl: "http://localhost:3000/empresa1",
      subdomainUrl: "http://empresa1.localhost:3000",
      primaryCustomDomainUrl: null,
    });

    expect(
      buildTenantAccessUrls({
        slug: "empresa1",
        appUrl: "https://moinhocrm.vercel.app",
        rootDomain: "moinhocrm.vercel.app",
      }),
    ).toEqual({
      pathUrl: "https://moinhocrm.vercel.app/empresa1",
      subdomainUrl: null,
      primaryCustomDomainUrl: null,
    });

    expect(
      buildTenantAccessUrls({
        slug: "empresa1",
        appUrl: "https://sistemasaas.com.br",
        rootDomain: "sistemasaas.com.br",
        primaryCustomDomain: "empresa1.com.br",
      }),
    ).toEqual({
      pathUrl: "https://sistemasaas.com.br/empresa1",
      subdomainUrl: "https://empresa1.sistemasaas.com.br",
      primaryCustomDomainUrl: "https://empresa1.com.br",
    });
  });

  it("rewrites only existing tenant slugs on root hosts and skips reserved/CMS paths", async () => {
    const knownSlugs = new Set(["empresa1", "empresa2"]);
    let lookupCount = 0;
    const tenantSlugExists = async (slug: string) => {
      lookupCount += 1;
      return knownSlugs.has(slug);
    };

    // Reserved routes never trigger DB lookup
    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/backoffice/tenants",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({ action: "next" });
    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/admin/login",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({ action: "next" });
    expect(lookupCount).toBe(0);

    // Backoffice stays strictly on platform root (never rewritten under /<slug>/backoffice)
    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/empresa1/backoffice",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({ action: "next" });

    // Tenant-scoped admin & auth routes rewrite with basePath
    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/empresa1/admin/pages",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({
      action: "rewrite",
      rewritePathname: "/admin/pages",
      rewriteSearch: "",
      tenantSlug: "empresa1",
      basePath: "/empresa1",
    });

    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/empresa1/api/auth/login",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({
      action: "rewrite",
      rewritePathname: "/api/auth/login",
      rewriteSearch: "",
      tenantSlug: "empresa1",
      basePath: "/empresa1",
    });

    // Known tenant root and nested path rewrite cleanly
    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/empresa1",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({
      action: "rewrite",
      rewritePathname: "/",
      rewriteSearch: "",
      tenantSlug: "empresa1",
      basePath: "/empresa1",
    });

    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/empresa2/equipamentos",
        search: "?categoria=moinhos",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({
      action: "rewrite",
      rewritePathname: "/equipamentos",
      rewriteSearch: "?categoria=moinhos",
      tenantSlug: "empresa2",
      basePath: "/empresa2",
    });

    // Unknown slug (default tenant CMS page like /empresa) passes through without rewrite
    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/empresa",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({ action: "next" });

    // Custom domain never rewrites path prefix
    expect(
      await decideProxyRouting({
        hostname: "empresa1.com.br",
        pathname: "/empresa1",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({ action: "next" });
  });

  it("redirects legacy /moinho and /moinho/** paths to /moinhomaquinas with 308 when migrated", async () => {
    const knownSlugs = new Set(["moinhomaquinas"]);
    const tenantSlugExists = async (slug: string) => knownSlugs.has(slug);

    expect(
      await decideProxyRouting({
        hostname: "moinhocrm.vercel.app",
        pathname: "/moinho",
        search: "",
        env: PROD_VERCEL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({
      action: "redirect",
      destinationPathname: "/moinhomaquinas",
      destinationSearch: "",
      status: 308,
    });

    expect(
      await decideProxyRouting({
        hostname: "localhost:3000",
        pathname: "/moinho/equipamentos",
        search: "?categoria=moinhos",
        env: LOCAL_ENV,
        tenantSlugExists,
      }),
    ).toEqual({
      action: "redirect",
      destinationPathname: "/moinhomaquinas/equipamentos",
      destinationSearch: "?categoria=moinhos",
      status: 308,
    });
  });
});

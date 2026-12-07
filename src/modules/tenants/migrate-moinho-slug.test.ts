import { describe, expect, it } from "vitest";
import { isPlatformRootDomainHostname } from "@/modules/tenants/migrate-moinho-slug";
import type { ProxyRoutingEnv } from "@/modules/tenants/proxy-routing";

const LOCAL_ENV: ProxyRoutingEnv = {
  NODE_ENV: "development",
  APP_ENV: "local",
  APP_URL: "http://localhost:3000",
  APP_ROOT_DOMAIN: "localhost",
  DEFAULT_TENANT_HOST: "localhost",
};

const PROD_ENV: ProxyRoutingEnv = {
  NODE_ENV: "production",
  APP_ENV: "production",
  APP_URL: "https://moinhocrm.vercel.app",
  APP_ROOT_DOMAIN: "moinhocrm.vercel.app",
  DEFAULT_TENANT_HOST: "moinhocrm.vercel.app",
};

const CUSTOM_SAAS_ENV: ProxyRoutingEnv = {
  NODE_ENV: "production",
  APP_ENV: "production",
  APP_URL: "https://moinhocms.com.br",
  APP_ROOT_DOMAIN: "moinhocms.com.br",
  DEFAULT_TENANT_HOST: "moinhocms.com.br",
};

describe("isPlatformRootDomainHostname", () => {
  it("detects localhost, 127.0.0.1, *.vercel.app, and APP_ROOT_DOMAIN as reserved root hosts", () => {
    expect(isPlatformRootDomainHostname("localhost", LOCAL_ENV)).toBe(true);
    expect(isPlatformRootDomainHostname("localhost:3000", LOCAL_ENV)).toBe(true);
    expect(isPlatformRootDomainHostname("127.0.0.1", LOCAL_ENV)).toBe(true);
    expect(isPlatformRootDomainHostname("moinhocrm.vercel.app", PROD_ENV)).toBe(true);
    expect(isPlatformRootDomainHostname("moinhocrm-homolog.vercel.app", PROD_ENV)).toBe(true);
    expect(isPlatformRootDomainHostname("moinhocms.com.br", CUSTOM_SAAS_ENV)).toBe(true);
  });

  it("allows real tenant custom domains and tenant subdomains", () => {
    expect(isPlatformRootDomainHostname("moinhomaquinas.com.br", LOCAL_ENV)).toBe(false);
    expect(isPlatformRootDomainHostname("moinhomaquinas.com.br", PROD_ENV)).toBe(false);
    expect(isPlatformRootDomainHostname("www.moinhomaquinas.com.br", PROD_ENV)).toBe(false);
    expect(isPlatformRootDomainHostname("cliente1.moinhocms.com.br", CUSTOM_SAAS_ENV)).toBe(false);
  });
});


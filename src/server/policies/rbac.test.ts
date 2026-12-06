import { describe, expect, it } from "vitest";
import type { AuthContext } from "@/modules/auth/types";
import { assertTenantScope, ForbiddenError, hasPermission } from "@/server/policies/rbac";

const sampleContext: AuthContext = {
  userId: "user-1",
  email: "editor@moinho.local",
  name: "Editor",
  isPlatformAdmin: false,
  sessionId: "session-1",
  tenantId: "tenant-a",
  tenantSlug: "tenant-a",
  tenantName: "Tenant A",
  roleKey: "EDITOR",
  roleName: "Editor de Conteúdo",
  permissions: ["pages.read", "pages.update"],
};

describe("RBAC policies", () => {
  it("denies by default and grants only explicit permissions", () => {
    expect(hasPermission(null, "pages.read")).toBe(false);
    expect(hasPermission(sampleContext, "pages.read")).toBe(true);
    expect(hasPermission(sampleContext, "pages.publish")).toBe(false);
    expect(hasPermission(sampleContext, "users.manage")).toBe(false);
  });

  it("enforces tenant isolation with assertTenantScope", () => {
    expect(() => assertTenantScope(sampleContext, "tenant-a")).not.toThrow();
    expect(() => assertTenantScope(sampleContext, "tenant-b")).toThrow(ForbiddenError);
    expect(() => assertTenantScope(sampleContext, "")).toThrow(ForbiddenError);
  });
});

# Data Model: Phase 15 — Strict Tenant-Scoped `/admin` & Independent `/backoffice`

**Feature:** `005-strict-tenant-admin-and-backoffice-governance`  
**Schema:** `prisma/schema.prisma`

---

## 1. Novo Enum `SessionScope` e Evolução de `Session`

Permite diferenciar de forma explícita e auditável no banco de dados sessões de **Plataforma (Super Admin)**, sessões **Tenant (Cliente)** e sessões temporárias de **Impersonação (Suporte)** sem exigir vínculo `Membership` para o Super Admin.

```prisma
enum SessionScope {
  PLATFORM
  TENANT
  PLATFORM_IMPERSONATION
}

model Session {
  id               String       @id @default(cuid())
  userId           String
  scope            SessionScope @default(TENANT)
  activeTenantId   String?
  refreshTokenHash String       @unique
  expiresAt        DateTime
  revokedAt        DateTime?
  ipAddress        String?
  userAgent        String?
  createdAt        DateTime     @default(now())
  updatedAt        DateTime     @updatedAt

  user         User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  activeTenant Tenant? @relation(fields: [activeTenantId], references: [id], onDelete: SetNull)

  @@index([userId, revokedAt])
  @@index([userId, scope, revokedAt])
  @@index([expiresAt])
}
```

### Invariantes de Integridade por Escopo

- `scope = PLATFORM`: exige `user.isPlatformAdmin === true` e `activeTenantId === null`. Não consulta `Membership`.
- `scope = TENANT`: exige `activeTenantId !== null`, `user.isPlatformAdmin === false` (em login padrão de tenant) e `Membership` `ACTIVE` para `(userId, activeTenantId)`.
- `scope = PLATFORM_IMPERSONATION`: exige `user.isPlatformAdmin === true` e `activeTenantId !== null` (apontando para `Tenant` `ACTIVE`), sem criar `Membership`.

---

## 2. Desvinculação de Memberships do Super Admin

- Script idempotente `prisma/scripts/detach-superadmin-memberships.ts` (`pnpm db:detach-superadmin-memberships`):
  1. Localiza todos os usuários com `isPlatformAdmin = true`.
  2. Remove quaisquer linhas `Membership` vinculadas a esses usuários em tenants de clientes.
  3. Revoga sessões antigas com `activeTenantId != null` dessas contas e registra `AuditLog` (`platform.superadmin_memberships_detached`).

---

## 3. Regras de Isolamento em `User` e `Membership`

- `listTenantMembers(tenantId)` exclui obrigatoriamente usuários com `isPlatformAdmin = true`.
- `updateTenantMember` altera apenas `Membership.roleId` e `Membership.status` dentro do `tenantId` ativo, proibindo mutações globais em `User.isActive` ou `User.name` quando o usuário possuir vínculos em outros tenants, e rejeitando qualquer operação sobre contas `isPlatformAdmin`.
- `createTenantUser` rejeita com `403`/`400` tentativas de vincular um e-mail pertencente a `isPlatformAdmin`.

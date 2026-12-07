# Data Model: Phase 14 — SaaS Root Sales Page & `moinhomaquinas` Migration

**Feature:** `004-saas-landing-and-moinhomaquinas-migration`  
**Schema:** `prisma/schema.prisma`

---

## 1. Nova Entidade: `PlatformLead`

Tabela dedicada à captação comercial da página de venda do SaaS na raiz (`/`), isolada da tabela multi-tenant `Lead` (que pertence exclusivamente a cada cliente tenant).

```prisma
model PlatformLead {
  id                String     @id @default(cuid())
  name              String
  email             String
  phone             String?
  company           String?
  segment           String?
  desiredPlan       String?
  message           String
  source            String     @default("saas-landing")
  originPath        String?
  consentAccepted   Boolean    @default(false)
  consentAt         DateTime?
  consentVersion    String?
  status            LeadStatus @default(NEW)
  notes             String?
  ipAddress         String?
  convertedTenantId String?
  createdAt         DateTime   @default(now())
  updatedAt         DateTime   @updatedAt

  convertedTenant Tenant? @relation(fields: [convertedTenantId], references: [id], onDelete: SetNull)

  @@index([status, createdAt])
  @@index([email])
}
```

### Relação opcional em `Tenant`

```prisma
model Tenant {
  // ... campos existentes ...
  convertedFromLeads PlatformLead[]
}
```

### Regras de Integridade e Segurança

- `consentAccepted` é validado como `true` pela camada de serviço (`src/modules/saas/leads-service.ts`), gravando `consentAt = new Date()` e `consentVersion = "v1"`.
- `convertedTenantId` permite rastrear no `/backoffice` qual tenant foi provisionado a partir de um lead comercial, sem quebrar se o tenant vier a ser excluído (`onDelete: SetNull`).
- Acesso de leitura/edição restrito exclusivamente a `User.isPlatformAdmin === true` via `requirePlatformAdmin()`.

---

## 2. Migração de Dados Existentes (`moinho` → `moinhomaquinas`)

Não exige alteração estrutural de colunas em `Tenant` ou `Domain`; executada via script idempotente `prisma/scripts/migrate-moinho-to-moinhomaquinas.ts`:

1. **`Tenant`**:
   - Busca `slug: "moinho"` e `slug: "moinhomaquinas"`.
   - Caso exista apenas `"moinho"`, atualiza `slug` para `"moinhomaquinas"` preservando `id` e 100% dos registros filhos.
2. **`Domain`**:
   - Remove registros do tenant cujo `hostname` corresponda a hosts raiz da plataforma (`localhost`, `127.0.0.1`, `moinhocrm.vercel.app`, `moinhocrm-homolog.vercel.app`, `APP_ROOT_DOMAIN` ou `*.vercel.app`).
   - Preserva integralmente eventuais domínios próprios verificados ou pendentes (ex.: `moinhomaquinas.com.br`).
3. **`AuditLog`**:
   - Registra evento `tenant.slug_migrated` com metadata `{ fromSlug: "moinho", toSlug: "moinhomaquinas", removedRootDomains: [...] }`.

# Data Model: Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer

**Feature:** `006-platform-themes-plans-logs-and-site-importer`  
**Schema alvo:** `prisma/schema.prisma`

---

## 1. Novas Entidades e Enums

### 1.1 `PlatformSetting` (Singleton de Plataforma)

Armazena identidade global da plataforma, tema aplicado ao `/backoffice` e à Landing Page SaaS (`/`), conteúdo estruturado editável da Landing Page e política padrão de reciclagem de logs.

```prisma
model PlatformSetting {
  id                         String   @id @default("default")
  brandName                  String   @default("MoinhoCMS")
  tagline                    String?
  themeKey                   String   @default("industrial-default")
  themeTokens                Json?
  logoUrl                    String?
  darkLogoUrl                String?
  faviconUrl                 String?
  landingContentJson         Json?
  errorLogRetentionDays      Int      @default(30)
  errorLogAutoRecycleEnabled Boolean  @default(true)
  errorLogMaxRows            Int      @default(5000)
  updatedByUserId            String?
  createdAt                  DateTime @default(now())
  updatedAt                  DateTime @updatedAt
}
```

### 1.2 `PlatformPlan` (Planos Administráveis no Backoffice)

Substitui os planos estáticos hardcoded na Landing Page SaaS e nos formulários de provisionamento/edição de tenants.

```prisma
model PlatformPlan {
  id           String   @id @default(cuid())
  key          String   @unique
  name         String
  badge        String?
  subtitle     String
  priceLabel   String   @default("Sob consulta")
  billingCycle String   @default("custom")
  ctaLabel     String   @default("Solicitar demonstração")
  features     Json
  limits       Json?
  isFeatured   Boolean  @default(false)
  isActive     Boolean  @default(true)
  position     Int      @default(0)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([isActive, position])
}
```

### 1.3 `ErrorLogLevel` & `SystemErrorLog` (Logs de Erros com Reciclagem)

Registra falhas operacionais e exceções de aplicação de forma sanitizada e deduplicada por `fingerprint`, permitindo triagem e reciclagem manual ou automática.

```prisma
enum ErrorLogLevel {
  WARN
  ERROR
  FATAL
}

model SystemErrorLog {
  id               String        @id @default(cuid())
  level            ErrorLogLevel @default(ERROR)
  source           String
  code             String?
  message          String
  stack            String?
  path             String?
  method           String?
  statusCode       Int?
  tenantId         String?
  userId           String?
  requestId        String?
  fingerprint      String
  occurrences      Int           @default(1)
  metadata         Json?
  resolvedAt       DateTime?
  resolvedByUserId String?
  firstSeenAt      DateTime      @default(now())
  lastSeenAt       DateTime      @default(now())
  createdAt        DateTime      @default(now())

  tenant Tenant? @relation(fields: [tenantId], references: [id], onDelete: SetNull)

  @@index([resolvedAt, createdAt])
  @@index([level, createdAt])
  @@index([tenantId, createdAt])
  @@index([fingerprint, resolvedAt])
  @@index([lastSeenAt])
}
```

---

## 2. Evolução de Modelos Existentes

### 2.1 `SiteSetting`

Adiciona suporte a tokens visuais customizáveis e favicon próprio por tenant sem quebrar tenants existentes:

```prisma
// Campos adicionados em model SiteSetting:
themeTokens    Json?
faviconMediaId String?
```

### 2.2 `Tenant`

Adiciona relação opcional reversa para logs:

```prisma
// Relação adicionada em model Tenant:
errorLogs SystemErrorLog[]
```

---

## 3. Contratos Zod dos Campos JSON

### 3.1 `themeTokensSchema`

- Cores hex estritas (`/^#[0-9A-Fa-f]{6}$/`):
  - `primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer`
  - `action`, `onAction`, `accent`, `onAccent`
  - `surface`, `onSurface`, `surfaceAlt`, `outline`, `outlineSubtle`
  - `textSecondary`, `textMuted`, `whatsapp`, `onWhatsapp`
- `fontPreset`: `"industrial-condensed" | "clean-modern" | "editorial-sans" | "tech-mono"`
- `radiusPreset`: `"sharp" | "rounded" | "pill"`

### 3.2 `landingContentSchema`

- `hero`: `{ eyebrow, headline, subheadline, primaryCtaLabel, secondaryCtaLabel, pillars[] }`
- `features`: `{ eyebrow, heading, subheading, items: [{ code, title, summary, highlights[] }] }`
- `showcase`: `{ eyebrow, heading, subheading, cards: [{ label, description, href, tag }] }`
- `howItWorks`: `{ eyebrow, heading, subheading, routingModes[], steps[] }`
- `plansSection`: `{ eyebrow, heading, subheading }`
- `demoSection`: `{ eyebrow, heading, description, benefits[] }`
- `faq`: `{ heading, items: [{ question, answer }] }`
- `footer`: `{ tagline, copyrightNote }`
- `seo`: `{ title, description }`

### 3.3 `sitePackageManifestSchema` (v1.0 do Importador)

Estrutura completa documentada em [importador-sites-especificacao.md](file:///home/feijao/projetos/moinhocms/docs/importador-sites-especificacao.md):

- `schemaVersion: "1.0"`
- `tenant`: `{ name, slug, locale?, timezone?, planKey? }`
- `theme`: `{ themeKey, themeTokens? }`
- `siteSettings`: `{ brandName, tagline?, contactEmail?, contactPhone?, whatsappNumber?, address?, logoPath?, darkLogoPath?, faviconPath?, socialLinks? }`
- `menus`: `{ header: MenuItemSeed[], footer?: MenuItemSeed[] }`
- `categories`: `[{ name, slug, description?, position?, seoTitle?, seoDescription? }]`
- `products`: `[{ name, slug, categorySlug?, summary?, descriptionHtml?, application?, highlights?, specifications?, imagePaths?, status?, seoTitle?, seoDescription? }]`
- `pages`: `[{ title, slug, summary?, templateKey?, status?, seoTitle?, seoDescription?, sections: [{ type, variant?, isVisible?, data }] }]`
- `redirects`: `[{ fromPath, toPath, statusCode? }]`

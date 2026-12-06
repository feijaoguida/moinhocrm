# Modelo de Dados e Migrações — Ondas 1 e 2

**Feature:** `001-cms-usability-governance`  
**Schema base:** [prisma/schema.prisma](file:///home/feijao/projetos/moinhocms/prisma/schema.prisma)

---

## 1. Modelos Existentes Destravados Sem Migração

Os seguintes modelos e colunas **já estão presentes no banco** e serão expostos/conectados nas tarefas da Onda 1 sem alteração de schema:

- **`MediaAsset`**: `altText` (usado por `updateMediaAltText` em `09-01`).
- **`Article` e `ArticleCategory`**: `categoryId`, `coverImageId`, `seoTitle`, `seoDescription`, `robotsIndex`, `robotsFollow`, `scheduledFor` (`09-02`, `09-03`, `10-07`).
- **`ProductImage` e `ProductDocument`**: relação `1:N` com `Product` e `MediaAsset`, incluindo `position`, `isPrimary` e `title` (`09-02`).
- **`Product` e `Page`**: `seoTitle`, `seoDescription`, `canonicalUrl`, `robotsIndex`, `robotsFollow`, `ogImageUrl`, `scheduledFor` (`09-03`, `10-07`).
- **`Menu` e `MenuItem`**: suporte a múltiplas chaves (`header`, `footer`) e campo `openInNewTab` (`09-05`).
- **`Lead`**: campo `notes` já existente (`09-06`).
- **`Banner`**: campo `mobileImageId` já existente (`09-04`).

---

## 2. Migração 1 (Onda 1) — `add_site_contact_and_lead_lgpd`

Objetivo: centralizar contato/WhatsApp/logo/destinatário de leads no `SiteSetting` e registrar rastreabilidade e consentimento LGPD em `Lead`.

### Alterações em `SiteSetting`

| Campo                   | Tipo Prisma | Default / Nullable | Uso                                                                                                                                         |
| ----------------------- | ----------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `whatsappNumber`        | `String?`   | `null`             | Número oficial de WhatsApp (somente dígitos / E.164) usado em `site-context.ts`, `SiteShell`, Home e `QuoteRequestForm` (`09-04`, `10-03`). |
| `logoMediaId`           | `String?`   | `null`             | ID de `MediaAsset` pertencente ao tenant para logotipo customizável no painel (`09-04`, `10-03`).                                           |
| `leadNotificationEmail` | `String?`   | `null`             | Destinatário principal de alertas SMTP de novos leads, com fallback para `contactEmail` (`09-06`, `10-03`).                                 |

### Alterações em `Lead`

| Campo             | Tipo Prisma | Default / Nullable | Uso                                                                                           |
| ----------------- | ----------- | ------------------ | --------------------------------------------------------------------------------------------- |
| `originPath`      | `String?`   | `null`             | Caminho público onde o formulário foi enviado (ex.: `/equipamentos/moinho-mm-500`) (`09-06`). |
| `consentAccepted` | `Boolean`   | `@default(false)`  | Registro do aceite explícito de política/LGPD na submissão pública (`09-06`).                 |
| `consentAt`       | `DateTime?` | `null`             | Timestamp UTC do aceite no servidor (`09-06`).                                                |
| `consentVersion`  | `String?`   | `null`             | Versão do texto de consentimento apresentado (ex.: `"v1"`) (`09-06`).                         |

---

## 3. Migração 2 (Onda 2) — `add_page_published_revision`

Objetivo: isolar rascunho em edição (`Page` + `PageSection`) da revisão pública em produção (`publishedRevisionId`).

### Alterações em `Page`

| Campo                   | Tipo Prisma       | Default / Nullable                                                                                       | Uso                                                                                             |
| ----------------------- | ----------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `publishedRevisionId`   | `String? @unique` | `null`                                                                                                   | Aponta para a `PageRevision` atualmente visível no site público (`10-01`).                      |
| `hasUnpublishedChanges` | `Boolean`         | `@default(false)`                                                                                        | Indica no editor e no dashboard que o rascunho diverge da revisão publicada (`10-01`, `10-05`). |
| `publishedRevision`     | `PageRevision?`   | `@relation("PublishedPageRevision", fields: [publishedRevisionId], references: [id], onDelete: SetNull)` | Relação opcional para leitura pública da revisão congelada.                                     |

### Estrutura Tipada de `PageRevision.snapshot` (`10-01`)

```ts
export interface PageRevisionSnapshot {
  title: string;
  slug: string;
  summary: string | null;
  templateKey: string;
  status: ContentStatus;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  robotsIndex: boolean;
  robotsFollow: boolean;
  ogImageUrl: string | null;
  sections: Array<{
    id?: string;
    type: string;
    schemaVersion: number;
    position: number;
    variant: string;
    isVisible: boolean;
    data: Record<string, unknown>;
  }>;
}
```

### Regras de Integridade e Retrocompatibilidade

- **Fallback legado:** se `Page.status === "PUBLISHED"` e `publishedRevisionId === null`, as rotas públicas continuam renderizando `listPageSections(tenantId, page.id, { onlyVisible: true })` até que ocorra a próxima publicação explícita.
- **Ownership de mídia em relações:** antes de gravar `ProductImage`, `ProductDocument`, `Article.coverImageId` ou `SiteSetting.logoMediaId`, o serviço deve verificar `prisma.mediaAsset.findFirst({ where: { id, tenantId } })`.
- **Bloqueio de exclusão:** `ProductCategory` (já protegido) e `ArticleCategory` devem rejeitar exclusão com HTTP `409` enquanto houver registros vinculados.

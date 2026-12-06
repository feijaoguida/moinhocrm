# Tarefa 10-01 — Separação Rascunho vs. Publicado e Restauração de Revisões

- **Fase:** Phase 10 — Editorial Governance & Productivity (Onda 2)
- **SpecKit:** `US-07` · `T030`–`T034`
- **Status:** Pendente
- **Dependências:** Phase 09 concluída
- **Migração Prisma:** Sim — **Migração 2 (`add_page_published_revision`)**
- **Pacotes NPM:** Nenhum

## Objetivo
Garantir publicação segura: editar uma página já publicada altera apenas o rascunho de trabalho (`PageSection`), mantendo a versão no ar intacta até a publicação explícita (`publishedRevisionId`), com histórico completo de versões e restauração de seções.

## O que já existe (reutilizar)
- `PageRevision` em `prisma/schema.prisma` com `version`, `snapshot` (`Json`) e `createdByUserId`.
- `src/modules/pages/service.ts` e `src/modules/page-builder/service.ts`.
- `/preview/[pageId]` já lê `listPageSections` com token HS256 não indexável.

## Arquivos previstos
- `prisma/schema.prisma` + `prisma/migrations/*_add_page_published_revision/*`
- `src/modules/pages/service.ts`
- `src/modules/page-builder/service.ts`
- `src/app/api/admin/pages/[id]/revisions/route.ts` *(novo)*
- `src/app/api/admin/pages/[id]/publish/route.ts` *(novo)*
- `src/app/api/admin/pages/[id]/revisions/[revisionId]/restore/route.ts` *(novo)*
- `src/app/(public)/page.tsx`
- `src/app/(public)/[slug]/page.tsx`
- `src/components/admin/page-builder-editor.tsx`
- `src/app/(admin)/admin/pages/[id]/page.tsx`
- `src/modules/pages/service.test.ts` e `src/modules/page-builder/service.test.ts`

## Plano técnico detalhado

### 1. Migração 2 (`add_page_published_revision`)
- Em `Page`: adicionar `publishedRevisionId String? @unique`, `hasUnpublishedChanges Boolean @default(false)` e relação opcional `publishedRevision PageRevision? @relation("PublishedPageRevision", fields: [publishedRevisionId], references: [id], onDelete: SetNull)`.
- Rodar `pnpm prisma migrate dev --name add_page_published_revision` e `pnpm db:generate`.

### 2. Backend / API
- Atualizar `buildPageSnapshot` em `src/modules/pages/service.ts` para incluir o array ordenado `sections` junto aos metadados da `Page`.
- Qualquer mutação em `PageSection` (`addPageSection`, `updatePageSection`, `deletePageSection`, `reorderPageSections`, `duplicatePageSection`, `applyPageTemplate`) ou `updatePage` marca `hasUnpublishedChanges = true` quando `page.status === "PUBLISHED"`, sem alterar `publishedRevisionId`.
- Criar `publishPageDraft(ctx, pageId, ipAddress)` (`POST /api/admin/pages/[id]/publish`, exige `pages.publish` + CSRF):
  - Lê `Page` + `PageSection` atuais, cria nova `PageRevision` com snapshot completo, atualiza `status = PUBLISHED`, `publishedAt = page.publishedAt ?? now`, `publishedRevisionId = newRevision.id`, `hasUnpublishedChanges = false` e grava `AuditLog` (`pages.publish`).
- Criar `restorePageRevision(ctx, pageId, revisionId, ipAddress)` (`POST /api/admin/pages/[id]/revisions/[revisionId]/restore`, exige `pages.update` + CSRF):
  - Valida que a revisão pertence ao `pageId` e `ctx.tenantId`, substitui `Page` (metadados) e `PageSection` pelo snapshot da revisão e marca `hasUnpublishedChanges = true` (não substitui `publishedRevisionId` automaticamente sem publicar), gravando `AuditLog` (`pages.restore`).
- Criar `GET /api/admin/pages/[id]/revisions` (`pages.read`) listando revisões com autor, versão e data.
- Atualizar `getPublishedPageBySlug` / `src/app/(public)/page.tsx` e `src/app/(public)/[slug]/page.tsx` para renderizar as seções de `publishedRevision.snapshot.sections` (filtrando `isVisible === true`), com fallback automático para `listPageSections` quando `publishedRevisionId === null` (retrocompatibilidade com páginas legadas).

### 3. UI
- Passar `pageStatus`, `hasUnpublishedChanges` e `canPublish` (`hasPermission(auth, "pages.publish")`) em `src/app/(admin)/admin/pages/[id]/page.tsx` para `PageBuilderEditor`.
- Em `page-builder-editor.tsx`:
  - Badge **Alterações não publicadas** quando `hasUnpublishedChanges === true`.
  - Botão **Publicar alterações** no topo (visível se `canPublish`).
  - Drawer **Histórico de Versões** listando revisões com botão **Restaurar como rascunho**.

## Segurança e Next.js 16.5
- Apenas usuários com `pages.publish` podem chamar `POST /api/admin/pages/[id]/publish`.
- `/preview/[pageId]` continua exibindo o rascunho atual protegido por token temporário e `noindex`.

## Testes e validação
- Testar: editar seção de página publicada não altera `publishedRevision.snapshot`; publicar atualiza `publishedRevisionId` e limpa `hasUnpublishedChanges`; restaurar revisão repõe seções sem derrubar o site público.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Alterações em rascunho aparecem no preview, mas o site público mantém a versão publicada anterior até a ação explícita "Publicar alterações".
- Restauração de versão recupera tanto metadados quanto todas as seções daquela versão.


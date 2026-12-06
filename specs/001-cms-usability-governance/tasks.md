# Checklist Mestre de Tarefas — Usabilidade e Governança

**Feature:** `001-cms-usability-governance`  
**Total:** 13 tarefas de Harness (`09-01`..`09-06` e `10-01`..`10-07`) quebradas em passos executáveis (`T001`..`T052`).  
**Legenda:** `[P]` = passível de execução paralela dentro da mesma tarefa/bloco.

---

## Phase 09 — Onda 1: Usabilidade e Fechamento Backend ↔ UI

### Tarefa 09-01: Biblioteca de Mídia Visual e `MediaPicker` Unificado (`US-01`)

- [ ] `T001` Estender `listMediaAssets` em `src/modules/media/service.ts` e `GET /api/admin/media` com filtros `search` e `type` (`image` | `pdf` | `all`).
- [ ] `T002` [P] Criar `src/components/admin/media-picker.tsx` (modal/seletor com busca, filtro imagem/PDF, thumbnails, seleção única/múltipla e upload inline).
- [ ] `T003` Refatorar `src/components/admin/media-manager.tsx` com modo Grade/Lista, thumbnails, upload múltiplo/drag-and-drop, edição inline de `altText` (`PATCH /api/admin/media/[id]`) e copiar URL.
- [ ] `T004` Integrar `MediaPicker` no `ImageField` de `src/components/admin/section-visual-form.tsx` e unificar o seletor de `src/components/admin/campaigns-manager.tsx`.
- [ ] `T005` [P] Adicionar testes de filtro/isolamento em `src/modules/media/` e validar `pnpm check` + `pnpm build`.

### Tarefa 09-02: Rich Text + CRUD Completo de Artigos, Categorias, Equipamentos (Galeria/PDFs) e `duplicatePage` (`US-02`)

- [ ] `T006` Instalar dependências Tiptap (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-underline`) e criar `src/components/admin/rich-text-editor.tsx` (`immediatelyRender: false`).
- [ ] `T007` [P] Implementar `getArticleById`, `deleteArticle` e CRUD de `ArticleCategory` em `src/modules/content/service.ts` + rotas `GET/DELETE /api/admin/articles/[id]` e `/api/admin/article-categories/**`.
- [ ] `T008` [P] Implementar `updateCategory` e sincronização transacional de `ProductImage` / `ProductDocument` em `src/modules/products/service.ts` + `PATCH /api/admin/categories/[id]`.
- [ ] `T009` [P] Corrigir `duplicatePage` em `src/modules/pages/service.ts` para clonar todas as `PageSection` da página de origem.
- [ ] `T010` Atualizar `articles-manager.tsx`, `products-manager.tsx`, `campaigns-manager.tsx` (Cases) e `section-visual-form.tsx` (`rich_text`) com Rich Text, edição/exclusão, categoria, capa, galeria e PDFs.
- [ ] `T011` Escrever testes em `content/service.test.ts`, `products/service.test.ts` e `pages/service.test.ts`; validar `pnpm check` + `pnpm build`.

### Tarefa 09-03: Painel Reutilizável de Metadados & SEO por Entidade (`US-03`)

- [ ] `T012` Garantir suporte a `ogImageUrl` em `updatePageInputSchema` (`src/modules/pages/service.ts`) e repasse para `buildPageMetadata` em `/` e `/[slug]`.
- [ ] `T013` Criar `src/components/admin/seo-fields-panel.tsx` (contadores de tamanho, `canonicalUrl`, `ogImageUrl` via `MediaPicker`, `robotsIndex`/`robotsFollow`, alertas objetivos e preview SERP/social).
- [ ] `T014` Integrar `SeoFieldsPanel` em `pages-manager.tsx` (com modal Editar/SEO e Arquivar/Excluir), `page-builder-editor.tsx`, `products-manager.tsx` e `articles-manager.tsx`.
- [ ] `T015` Adicionar testes de metadados/sitemap com `robotsIndex=false` e validar `pnpm check` + `pnpm build`.

### Tarefa 09-04: Alinhamento Admin ↔ Site Público (Home Editável, GA4/GTM, WhatsApp, Slots) (`US-04`)

- [ ] `T016` Criar Migração 1 (`add_site_contact_and_lead_lgpd`) adicionando `whatsappNumber`, `logoMediaId`, `leadNotificationEmail` em `SiteSetting` e campos LGPD/`originPath` em `Lead`.
- [ ] `T017` Registrar bloco `articles_grid` e atualizar `PageSectionsRenderer` (`src/components/page-builder/section-renderer.tsx`) para renderizar dados reais em `products_grid`, `categories_grid`, `project_cases` e `articles_grid`.
- [ ] `T018` Refatorar `src/app/(public)/page.tsx` para renderizar todas as seções da página `home` via `PageSectionsRenderer` e atualizar `prisma/seed.ts` idempotente.
- [ ] `T019` [P] Criar `src/components/public/analytics-scripts.tsx` (GA4/GTM) em `src/app/(public)/layout.tsx` e atualizar `CONTENT_SECURITY_POLICY` em `src/lib/security/headers.ts` + `headers.test.ts`.
- [ ] `T020` [P] Derivar `whatsappHref` de `SiteSetting` em `site-context.ts`, remover número hardcoded de `quote-request-form.tsx`/`page.tsx`, conectar slots `catalog-top`/`home-mid` e expor `mobileImageId` em `campaigns-manager.tsx`.
- [ ] `T021` Atualizar testes de `catalog.test.ts`, `headers.test.ts` e `public-site.test.ts`; validar `pnpm check` + `pnpm build`.

### Tarefa 09-05: Menus `header` e `footer`, Reordenação e Seletor de Páginas (`US-05`)

- [ ] `T022` Atualizar `src/modules/public/site-context.ts` e `src/components/public/site-shell.tsx` para suportar menu `footer` independente com fallback para `header`.
- [ ] `T023` Atualizar `src/app/(admin)/admin/menus/page.tsx` e `src/components/admin/menus-manager.tsx` com abas `header`/`footer`, reordenação `↑`/`↓` + arraste, checkbox `openInNewTab` e seletor de páginas/rotas internas.
- [ ] `T024` Validar `pnpm check` + `pnpm build`.

### Tarefa 09-06: Leads Operacionais, Notificação SMTP, Exportação CSV e LGPD/Honeypot (`US-06`)

- [ ] `T025` Instalar `nodemailer` + `@types/nodemailer`, adicionar `SMTP_*` opcionais em `src/lib/env/index.ts` + `.env.example` e criar `src/lib/mail/smtp.ts`.
- [ ] `T026` Atualizar `submitPublicLeadSchema` (`src/modules/leads/service.ts`) e `POST /api/public/leads` para honeypot `website`, `originPath`, consentimento LGPD obrigatório e disparo SMTP não-bloqueante.
- [ ] `T027` [P] Criar `GET /api/admin/leads/export` com sanitização anti-CSV-injection, filtros e `AuditLog` (`leads.export`).
- [ ] `T028` Atualizar `src/components/public/quote-request-form.tsx` (honeypot + consentimento LGPD + `originPath`) e `src/components/admin/leads-manager.tsx` (`createdAt`, modal/drawer de `notes`, atalhos WhatsApp/e-mail e botão Exportar CSV).
- [ ] `T029` Cobrir honeypot, LGPD e CSV em `src/modules/leads/service.test.ts`; validar `pnpm check` + `pnpm build`.

---

## Phase 10 — Onda 2: Segurança Editorial, Governança e Produtividade

### Tarefa 10-01: Separação Rascunho vs. Publicado e Restauração de Revisões (`US-07`)

- [ ] `T030` Criar Migração 2 (`add_page_published_revision`) adicionando `publishedRevisionId` e `hasUnpublishedChanges` em `Page`.
- [ ] `T031` Atualizar `pages/service.ts` e `page-builder/service.ts` para snapshots completos com seções, `publishPageDraft`, `restorePageRevision` e marcação de `hasUnpublishedChanges`.
- [ ] `T032` Criar `/api/admin/pages/[id]/revisions`, `/publish` e `/revisions/[revisionId]/restore`, e atualizar `/` e `/[slug]` para lerem `publishedRevision.snapshot.sections` (com fallback legado).
- [ ] `T033` Atualizar `page-builder-editor.tsx` com badge de alterações não publicadas, botão "Publicar alterações" e drawer de Histórico/Restauração.
- [ ] `T034` Adicionar testes em `pages/service.test.ts` e `page-builder/service.test.ts`; validar `pnpm check` + `pnpm build`.

### Tarefa 10-02: Refinamento de UX do Page Builder (`US-08`)

- [ ] `T035` Adicionar estado `isDirty` (`beforeunload` + confirmação ao trocar bloco), pilha Undo/Redo (`Ctrl+Z`/`Ctrl+Shift+Z`), seletor Desktop/Tablet/Mobile e restrição de "JSON Avançado" por `canEditRawJson` (`settings.manage`) em `page-builder-editor.tsx` e `admin/pages/[id]/page.tsx`.
- [ ] `T036` Validar `pnpm check` + `pnpm build`.

### Tarefa 10-03: Gestão de Usuários, Auditoria, Configurações do Site e Sidebar RBAC (`US-09`)

- [ ] `T037` Criar `src/modules/users/service.ts` + rotas `/api/admin/users/**` e `/api/admin/roles` (com trava do último `TENANT_ADMIN` ativo) e `GET /api/admin/audit`.
- [ ] `T038` Estender `updateSiteSettingsSchema` (`src/modules/seo/service.ts`) para `tagline`, `whatsappNumber`, `logoMediaId`, `socialLinks` e `leadNotificationEmail`.
- [ ] `T039` [P] Criar páginas `/admin/users`, `/admin/audit` e `/admin/settings` com `<Suspense>` e atualizar `AdminShell` + `AdminSidebarNav` para filtrar menus por `auth.permissions`.
- [ ] `T040` Escrever testes para regras de usuário/último admin e auditoria escopada por tenant; validar `pnpm check` + `pnpm build`.

### Tarefa 10-04: Redirect 301 Automático, Prevenção de Ciclos e Dependências (`US-10`)

- [ ] `T041` Implementar `createRedirectOnSlugChange` em `updatePage`, `updateProduct` e `updateArticle`, detecção de ciclos indiretos em `createRedirect` e lookup de redirect em `/equipamentos/[slug]` e `/conteudos/[slug]`.
- [ ] `T042` [P] Criar `getMediaAssetUsage` (`/api/admin/media/[id]/usage`) e `getPageUsage` (`/api/admin/pages/[id]/usage`), integrando avisos em `media-manager.tsx` e `pages-manager.tsx`.
- [ ] `T043` Adicionar testes em `sitemap-and-redirects.test.ts`; validar `pnpm check` + `pnpm build`.

### Tarefa 10-05: Dashboard Operacional Real (`US-11`)

- [ ] `T044` Atualizar `src/app/(admin)/admin/page.tsx` com queries de pendências reais (leads `NEW`, produtos publicados sem foto/categoria, artigos sem capa, páginas com alterações não publicadas) e últimas ações do `AuditLog` filtradas por RBAC.
- [ ] `T045` Validar `pnpm check` + `pnpm build`.

### Tarefa 10-06: Copiloto IA Legível e Contextual (`US-12`)

- [ ] `T046` Refatorar `ai-copilot-manager.tsx` para renderizar cartões formatados por `taskType` com botão "Copiar" e comparativo antes/depois (sem `<pre>` JSON cru).
- [ ] `T047` Criar `src/components/admin/ai-assist-button.tsx` e integrar atalhos contextuais em `seo-fields-panel.tsx`, `products-manager.tsx` e `articles-manager.tsx` (mantendo revisão humana obrigatória).
- [ ] `T048` Validar `pnpm check` + `pnpm build`.

### Tarefa 10-07: Agendamento Confiável de Publicação (`SCHEDULED`) (`US-13`)

- [ ] `T049` Adicionar `CRON_SECRET` em `src/lib/env/index.ts`, criar serviço idempotente `publishDueScheduledContent` e endpoint `POST /api/internal/cron/publish-scheduled` com `timingSafeEqual`.
- [ ] `T050` Adicionar seletor de data/hora (`America/Sao_Paulo`) para `SCHEDULED` nas UIs de Páginas e Artigos.
- [ ] `T051` Escrever testes de idempotência e autenticação do cron; validar `pnpm check` + `pnpm build`.
- [ ] `T052` Executar revisão final de ponta a ponta (build + verificação de runtime + atualização final de `PROGRESS.md` e `MEMORY.md`).

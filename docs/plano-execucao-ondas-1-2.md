# Plano Técnico de Execução — Ondas 1 e 2 (Fechamento Backend ↔ UI & Governança)

**Data:** 05/12/2026  
**Referências:** [plano-evolucao-cms.md](file:///home/feijao/projetos/moinhocms/docs/plano-evolucao-cms.md) e [SPEC.md](file:///home/feijao/projetos/moinhocms/docs/SPEC.md)  
**Objetivo:** Eliminar a distância entre o que o banco ([schema.prisma](file:///home/feijao/projetos/moinhocms/prisma/schema.prisma)) e os serviços (`src/modules/*`) já suportam e o que o painel administrativo expõe, entregando de forma incremental as **13 tarefas das Ondas 1 e 2** sem quebrar o isolamento multi-tenant, o RBAC server-side ou o SSR público.

---

## 1. Visão Geral de Dependências, Pacotes e Migrações

### 1.1. Ordem de Execução Recomendada

```text
ONDA 1 — Usabilidade e Fechamento Backend ↔ UI
  W1-01 (Media Picker + Biblioteca Visual)
    ├──▶ W1-02 (Rich Text + CRUD Artigos/Categorias + Galeria/PDFs Produtos + Fix duplicatePage)
    │      ├──▶ W1-03 (Painel SEO por Entidade + Preview SERP/Social)
    │      └──▶ W1-04 (Home 100% Editável + GA4/GTM + WhatsApp Dinâmico + Slots)
  W1-05 (Menus header/footer + Reordenação + Seletor de Páginas)   [paralelo após W1-01]
  W1-06 (Leads: Data/Notas + Export CSV + SMTP + Honeypot/LGPD)    [paralelo]

ONDA 2 — Segurança Editorial, Governança e Produtividade
  W2-01 (Rascunho vs. Publicado + PageRevision com snapshot de seções)
    ├──▶ W2-02 (Page Builder UX: Dirty State, Undo/Redo, Viewport, JSON restrito)
    └──▶ W2-07 (Agendamento SCHEDULED + Endpoint Cron idempotente)
  W2-03 (Telas /admin/users, /admin/audit, /admin/settings + Sidebar RBAC)
    └──▶ W2-05 (Dashboard Operacional com Pendências e Auditoria)
  W2-04 (Redirect 301 automático + Ciclos + Checagem de Dependências)
  W2-06 (Copiloto IA Legível + Atalhos Contextuais nos Editores)  [após W1-02 e W1-03]
```

### 1.2. Novas Dependências NPM (Mínimo Necessário)

| Pacote | Finalidade | Observação Técnica |
|---|---|---|
| `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-underline` | Editor Rich Text em `W1-02` | Configurar `immediatelyRender: false` no `useEditor` para compatibilidade SSR no Next.js 16 / React 19; saída HTML alinhada 1:1 à allowlist (`p`, `br`, `strong`, `b`, `em`, `i`, `u`, `h2`, `h3`, `h4`, `ul`, `ol`, `li`, `blockquote`, `a`) de [sanitize.ts](file:///home/feijao/projetos/moinhocms/src/lib/security/sanitize.ts). |
| `nodemailer` e `@types/nodemailer` | Notificação por e-mail SMTP em `W1-06` | Adapter agnóstico de provedor (SMTP corporativo, Resend SMTP, Postmark SMTP). |

### 1.3. Migrações Prisma Planejadas (Somente 2 Migrações Retrocompatíveis)

> **Importante:** `ProductImage`, `ProductDocument`, `Article`, `ArticleCategory`, `Menu`, `MenuItem` e os campos SEO de `Page`, `Product` e `Article` **já existem** em [schema.prisma](file:///home/feijao/projetos/moinhocms/prisma/schema.prisma) e não exigem alteração de schema.

1. **Migração 1 (Onda 1 — `add_site_contact_and_lead_lgpd`):**
   - `SiteSetting`: adicionar `whatsappNumber String?`, `logoMediaId String?`, `leadNotificationEmail String?`.
   - `Lead`: adicionar `originPath String?`, `consentAccepted Boolean @default(false)`, `consentAt DateTime?`, `consentVersion String?`.
2. **Migração 2 (Onda 2 — `add_page_published_revision`):**
   - `Page`: adicionar `publishedRevisionId String? @unique`, `hasUnpublishedChanges Boolean @default(false)` e relação opcional `publishedRevision PageRevision? @relation("PublishedPageRevision", fields: [publishedRevisionId], references: [id], onDelete: SetNull)`.
   - **Retrocompatibilidade:** páginas legadas com `publishedRevisionId = null` continuam lendo `PageSection` até a próxima publicação explícita.

---

## 2. Onda 1 — Usabilidade e Fechamento Backend ↔ UI

### W1-01 — Biblioteca de Mídia Visual + `MediaPicker` Unificado

- **Objetivo:** Substituir a tabela sem preview de [media-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/media-manager.tsx) e eliminar a dependência das 9 imagens fixas (`MOINHO_IMAGE_PRESETS`) em [section-visual-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/section-visual-form.tsx).
- **O que já existe no backend:** `uploadMediaAsset`, `listMediaAssets`, `updateMediaAltText` e `deleteMediaAsset` em [media/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/media/service.ts); `PATCH /api/admin/media/[id]` (`altText`); validação por magic bytes (`JPEG`, `PNG`, `WebP`, `PDF`) e `/api/media/[id]`.
- **Schema / Env:** Nenhuma alteração.
- **Backend / API:**
  - Estender `listMediaAssets(tenantId, options?: { search?: string; type?: "image" | "pdf" | "all"; limit?: number })` e `GET /api/admin/media` para filtrar por `originalFilename` / `altText` e `mimeType` (`image/*` vs. `application/pdf`).
- **UI:**
  - Criar `src/components/admin/media-picker.tsx`: modal/seletor reutilizável com busca, filtro por tipo (`image` / `pdf` / `all`), grade com thumbnails (`/api/media/[id]`), suporte a seleção única ou múltipla e upload rápido inline (mesmo padrão seguro de `POST /api/admin/media`).
  - Refatorar [media-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/media-manager.tsx): alternância Grade (com thumbnails) / Lista, área de drag-and-drop com upload múltiplo, busca e filtro por tipo, edição inline de `altText` via `PATCH /api/admin/media/[id]` e botão "Copiar URL".
  - Atualizar `ImageField` em [section-visual-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/section-visual-form.tsx) para abrir o `MediaPicker` (mantendo `MOINHO_IMAGE_PRESETS` apenas como aba secundária de atalhos) e unificar o seletor local de [campaigns-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/campaigns-manager.tsx) usando `MediaPicker`.
- **Testes & Critérios de Aceite:**
  - Teste de filtro `type` e `search` em `listMediaAssets` respeitando isolamento por `tenantId`.
  - Usuário envia múltiplas imagens por drag-and-drop, edita `altText`, visualiza thumbnails em `/admin/media` e seleciona uma mídia diretamente em um bloco do Page Builder.

---

### W1-02 — Rich Text + CRUD Completo de Artigos, Categorias, Equipamentos (Galeria/PDFs) e Fix de Duplicação

- **Objetivo:** Fechar todos os CRUDs que já existem no schema/backend, remover edição de HTML cru por `<textarea>` e corrigir a duplicação de páginas.
- **O que já existe no backend:** `PATCH /api/admin/articles/[id]`, `updateArticle` (com `categoryId`, `coverImageId`, `seoTitle`, `seoDescription`) em [content/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/content/service.ts); tabelas `ProductImage`, `ProductDocument` e `ArticleCategory`; `sanitizeRichHtml`.
- **Schema / Env:** Nenhuma alteração.
- **Backend / API:**
  - [content/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/content/service.ts): adicionar `getArticleById`, `deleteArticle` e CRUD de `ArticleCategory` (`listArticleCategories`, `createArticleCategory`, `updateArticleCategory`, `deleteArticleCategory` bloqueando exclusão se houver artigos vinculados).
  - [articles/[id]/route.ts](file:///home/feijao/projetos/moinhocms/src/app/api/admin/articles/[id]/route.ts): adicionar `GET` e `DELETE` (exigindo `articles.manage`, CSRF e auditoria).
  - Criar `/api/admin/article-categories/route.ts` e `/api/admin/article-categories/[id]/route.ts`.
  - [products/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/products/service.ts): adicionar `updateCategory`; retornar `images` e `documents` em `listProducts` / `getProductById`; aceitar `images: [{ mediaAssetId, isPrimary, position }]` e `documents: [{ mediaAssetId, title, position }]` em `createProduct` e `updateProduct`, sincronizando em transação após validar que todo `mediaAssetId` pertence a `ctx.tenantId` (e que documentos possuem `mimeType === "application/pdf"`).
  - [categories/[id]/route.ts](file:///home/feijao/projetos/moinhocms/src/app/api/admin/categories/[id]/route.ts): adicionar `PATCH`.
  - [pages/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/pages/service.ts): corrigir `duplicatePage` para clonar todas as `PageSection` da página original ordenadas por `position` dentro da transação Prisma.
- **UI:**
  - Criar `src/components/admin/rich-text-editor.tsx` (Tiptap com `immediatelyRender: false` e toolbar enxuta: H2, H3, Negrito, Itálico, Sublinhado, Lista, Lista Numerada, Citação e Link validado com `isSafeHref`).
  - Atualizar [articles-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/articles-manager.tsx): adicionar botões **Editar** e **Excluir**, seletor de `categoryId` + mini-gestão de categorias editoriais, `MediaPicker` para `coverImageId` e `RichTextEditor` no conteúdo.
  - Atualizar [products-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/products-manager.tsx): edição inline de categorias, seção **Galeria de Imagens** (`MediaPicker` múltiplo, marcar principal, reordenar `↑`/`↓`, remover), seção **Fichas Técnicas PDF** (`MediaPicker` filtrado para PDF + campo título) e `RichTextEditor` na Descrição Técnica.
  - Substituir `<textarea>` HTML cru por `RichTextEditor` em [campaigns-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/campaigns-manager.tsx) (Projetos/Cases) e [section-visual-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/section-visual-form.tsx) (bloco `rich_text`).
- **Testes & Critérios de Aceite:**
  - Testes unitários/serviço: `duplicatePage` clona seções mantendo ordem/dados; `updateProduct` rejeita `mediaAssetId` de outro tenant e rejeita não-PDF em `ProductDocument`; `deleteArticleCategory` bloqueia categoria em uso.
  - Artigos podem ser criados, editados (categoria, capa, Rich Text) e excluídos sem digitar HTML; galeria e PDFs do produto aparecem imediatamente em `/equipamentos/[slug]`.

---

### W1-03 — Painel Reutilizável de Metadados & SEO por Entidade + Preview SERP/Social

- **Objetivo:** Expor na UI os campos de SEO já modelados para Páginas, Equipamentos e Artigos, com feedback claro de tamanho e pré-visualização.
- **O que já existe no backend:** `seoTitle`, `seoDescription`, `canonicalUrl`, `robotsIndex`, `robotsFollow`, `ogImageUrl` em `Page`; `seoTitle`, `seoDescription`, `robotsIndex`, `robotsFollow` em `Product` e `Article`; `PATCH/DELETE /api/admin/pages/[id]`; `buildPageMetadata`.
- **Schema / Env:** Nenhuma alteração.
- **Backend / API:**
  - Garantir `ogImageUrl` em `updatePageInputSchema` ([pages/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/pages/service.ts)) e repassar `ogImageUrl` para `buildPageMetadata` em [page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/page.tsx) e [[slug]/page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/[slug]/page.tsx).
- **UI:**
  - Criar `src/components/admin/seo-fields-panel.tsx`: campos `seoTitle` (contador recomendado 30–60 chars), `seoDescription` (70–155 chars), `canonicalUrl` (opcional), `ogImageUrl` via `MediaPicker`, checkboxes `robotsIndex` ("Permitir indexação") e `robotsFollow`, alertas objetivos (ex.: meta description ausente, título muito longo) sem pontuação gamificada, e preview aproximado de Google SERP + card social (WhatsApp/LinkedIn) com aviso de dependência de cache externo.
  - Integrar em [pages-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/pages-manager.tsx) (ações "Configurações & SEO" e "Arquivar/Excluir") e no cabeçalho de [page-builder-editor.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/page-builder-editor.tsx) (drawer de propriedades da página).
  - Integrar aba/seção SEO nos drawers de [products-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/products-manager.tsx) e [articles-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/articles-manager.tsx).
- **Testes & Critérios de Aceite:**
  - Alterar `seoTitle`, `seoDescription`, `robotsIndex` e `ogImageUrl` no painel reflete no `<head>` público e exclui/inclui a URL no `sitemap.xml`.

---

### W1-04 — Alinhamento Admin ↔ Site Público (Home 100% Editável, GA4/GTM, WhatsApp Dinâmico e Slots)

- **Objetivo:** Garantir que tudo que é configurado no painel tenha efeito real no site público e eliminar trechos/números hardcoded.
- **O que já existe no backend:** 14 blocos tipados no Page Builder ([catalog.ts](file:///home/feijao/projetos/moinhocms/src/modules/page-builder/catalog.ts)), `SiteSetting.ga4MeasurementId`, `SiteSetting.gtmContainerId`, `getActiveBanners`, `getPublishedProducts`, `getPublishedProjectCases`, `getPublishedArticles`.
- **Schema (Migração 1):** Adicionar `whatsappNumber String?`, `logoMediaId String?` e `leadNotificationEmail String?` em `SiteSetting`.
- **Backend / Page Builder / Segurança:**
  - Adicionar bloco `articles_grid` em [catalog.ts](file:///home/feijao/projetos/moinhocms/src/modules/page-builder/catalog.ts), `metadata.ts`, [section-visual-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/section-visual-form.tsx) e [section-renderer.tsx](file:///home/feijao/projetos/moinhocms/src/components/page-builder/section-renderer.tsx).
  - Enriquecer `PageSectionsRenderer` para aceitar `dynamicData?: { products, categories, projects, articles, whatsappHref }` e renderizar os cards reais em `products_grid`, `categories_grid`, `project_cases` e `articles_grid` (deixando de renderizar apenas caixas estáticas).
  - Refatorar [src/app/(public)/page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/page.tsx) para renderizar todas as seções visíveis da página `home` via `PageSectionsRenderer` com `dynamicData` carregado no servidor (mantendo fallback mínimo apenas se a página `home` não tiver seções), e atualizar [seed.ts](file:///home/feijao/projetos/moinhocms/prisma/seed.ts) de forma idempotente para semear os blocos da Home.
  - Atualizar [site-context.ts](file:///home/feijao/projetos/moinhocms/src/modules/public/site-context.ts) para expor `whatsappHref` derivado de `SiteSetting.whatsappNumber || SiteSetting.contactPhone`, removendo o número `5549991458820` hardcoded de [quote-request-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/public/quote-request-form.tsx) e [page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/page.tsx).
  - Criar `src/components/public/analytics-scripts.tsx` (renderizando GA4 `G-...` e GTM `GTM-...` com `next/script` `afterInteractive` quando configurados) em [src/app/(public)/layout.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/layout.tsx).
  - Atualizar `CONTENT_SECURITY_POLICY` em [headers.ts](file:///home/feijao/projetos/moinhocms/src/lib/security/headers.ts) (e seu teste em `headers.test.ts`) para permitir `https://www.googletagmanager.com` em `script-src` e domínios de `google-analytics.com` / `googletagmanager.com` em `connect-src` e `img-src`.
  - Renderizar banner ativo do slot `catalog-top` em `/equipamentos` e `home-mid` na Home; adicionar seletor de `mobileImageId` no drawer de banners em [campaigns-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/campaigns-manager.tsx).
- **Testes & Critérios de Aceite:**
  - Reordenar ou ocultar qualquer seção da página `home` no Page Builder altera imediatamente a Home pública; `headers.test.ts` atualizado passa; WhatsApp de todas as páginas reflete `SiteSetting`.

---

### W1-05 — Menus Utilizáveis (`header` e `footer`, Reordenação e Seletor de Páginas)

- **Objetivo:** Tornar [menus-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/menus-manager.tsx) prático para usuários não técnicos e separar a navegação de rodapé da do cabeçalho.
- **O que já existe no backend:** `Menu`, `MenuItem` (`position`, `openInNewTab`), `upsertMenuWithItems` em [menus/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/menus/service.ts) e `PUT /api/admin/menus`.
- **Schema / Env:** Nenhuma alteração.
- **Backend / Contexto:**
  - Atualizar [site-context.ts](file:///home/feijao/projetos/moinhocms/src/modules/public/site-context.ts) para carregar `header` e `footer` (`getMenuByKey(tenant.tenantId, "footer")`) em paralelo, e atualizar [site-shell.tsx](file:///home/feijao/projetos/moinhocms/src/components/public/site-shell.tsx) para usar `footerMenuItems` no rodapé (com fallback para `menuItems`).
- **UI:**
  - Passar páginas publicadas/rascunho do tenant + rotas fixas (`/`, `/equipamentos`, `/projetos`, `/conteudos`, `/contato`) em `src/app/(admin)/admin/menus/page.tsx` para [menus-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/menus-manager.tsx).
  - Adicionar abas `Cabeçalho (header)` e `Rodapé (footer)`, botões `↑`/`↓` + drag-and-drop para reordenar, checkbox `Abrir em nova aba` (`openInNewTab`) e seletor rápido de página/rota interna.
- **Testes & Critérios de Aceite:**
  - Usuário adiciona página interna por seletor, reordena itens, marca "Abrir em nova aba", salva o menu `footer` e vê ambos refletidos corretamente no site público.

---

### W1-06 — Leads Operacionais, Notificação SMTP, Exportação CSV e LGPD/Honeypot

- **Objetivo:** Transformar a caixa de entrada de leads em ferramenta comercial utilizável e proteger o formulário público contra spam e exigências de LGPD.
- **O que já existe no backend:** `submitPublicLead`, `listLeads`, `updateLeadStatus` (incluindo campo `notes` no Prisma e no Zod) em [leads/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/leads/service.ts), rate limit em `/api/public/leads`.
- **Schema / Env (Migração 1):**
  - `Lead`: adicionar `originPath String?`, `consentAccepted Boolean @default(false)`, `consentAt DateTime?`, `consentVersion String?`.
  - [env/index.ts](file:///home/feijao/projetos/moinhocms/src/lib/env/index.ts) e `.env.example`: adicionar variáveis opcionais `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
- **Backend / API:**
  - Criar `src/lib/mail/smtp.ts` usando `nodemailer` (escape de HTML nos campos do lead; se SMTP não estiver configurado, ignora silenciosamente sem erro).
  - Atualizar `submitPublicLeadSchema` e `POST /api/public/leads`: aceitar campo honeypot `website` (se preenchido, retornar HTTP `201` silencioso sem salvar no banco), validar `consentAccepted: z.literal(true)`, gravar `consentAt = new Date()` e `originPath`, e disparar notificação por e-mail em `try/catch` para `SiteSetting.leadNotificationEmail || SiteSetting.contactEmail` (sem falhar a submissão do visitante caso o SMTP falhe).
  - Criar `GET /api/admin/leads/export`: exige permissão `leads.read`, aplica os filtros de status/busca, previne CSV formula injection (prefixando `'` em células iniciadas por `=`, `+`, `-`, `@`) e grava `AuditLog` (`action: "leads.export"`).
- **UI:**
  - [quote-request-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/public/quote-request-form.tsx): adicionar input honeypot oculto (`tabIndex={-1}`, `autoComplete="off"`), enviar `originPath: window.location.pathname` e checkbox obrigatório de consentimento LGPD.
  - [leads-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/leads-manager.tsx): exibir `createdAt` formatado (`America/Sao_Paulo`), drawer/modal de detalhes com edição de `notes` (via `PATCH /api/admin/leads/[id]`), atalhos `WhatsApp` / `Responder por e-mail` e botão "Exportar CSV".
- **Testes & Critérios de Aceite:**
  - Testes: submissão sem `consentAccepted` retorna 400; submissão com honeypot preenchido não persiste no banco; exportação CSV neutraliza fórmulas e exige `leads.read`.

---

## 3. Onda 2 — Segurança Editorial, Governança e Produtividade

### W2-01 — Separação Rascunho vs. Publicado + Histórico Completo e Restauração de Revisões

- **Objetivo:** Impedir que edições em uma página publicada vão ao ar antes da publicação explícita e permitir restaurar versões anteriores com todas as seções.
- **Schema (Migração 2):** `Page.publishedRevisionId String? @unique`, `Page.hasUnpublishedChanges Boolean @default(false)`, relação `publishedRevision PageRevision?`.
- **Backend / API:**
  - [pages/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/pages/service.ts) e [page-builder/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/page-builder/service.ts):
    - Incluir o array ordenado de `sections` dentro de `PageRevision.snapshot`.
    - Modificações em `updatePage` ou nas seções (`addPageSection`, `updatePageSection`, `deletePageSection`, `reorderPageSections`, `duplicatePageSection`, `applyPageTemplate`) atualizam o rascunho e marcam `hasUnpublishedChanges = true` sem sobrescrever `publishedRevisionId`.
    - Criar `publishPageDraft(ctx, pageId)` (`POST /api/admin/pages/[id]/publish`, permissão `pages.publish`): gera nova `PageRevision` com snapshot completo, define `status = PUBLISHED`, `publishedAt`, `publishedRevisionId` e `hasUnpublishedChanges = false`.
    - Criar `restorePageRevision(ctx, pageId, revisionId)` (`POST /api/admin/pages/[id]/revisions/[revisionId]/restore`, permissão `pages.update`): restaura metadados + `PageSection` a partir do `snapshot` e marca `hasUnpublishedChanges = true`.
    - Criar `GET /api/admin/pages/[id]/revisions` (`pages.read`).
    - Páginas públicas (`/` e `/[slug]`) passam a ler as seções de `page.publishedRevision.snapshot.sections` (fallback para `listPageSections` quando `publishedRevisionId == null`); `/preview/[pageId]` continua lendo o rascunho (`listPageSections`).
- **UI:**
  - Em [page-builder-editor.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/page-builder-editor.tsx): badge "Alterações não publicadas", botão **"Publicar alterações"** (exibido se `canPublish`) e drawer **"Histórico de Versões"** com ação "Restaurar versão".
- **Testes & Critérios de Aceite:**
  - Editar bloco de página publicada aparece em `/preview/[pageId]`, mas o HTML público continua mostrando a revisão anterior até clicar em "Publicar alterações".

---

### W2-02 — Refinamento de UX do Page Builder

- **Objetivo:** Tornar o editor visual seguro contra perda de trabalho, responsivo e adequado para usuários não técnicos.
- **UI (`page-builder-editor.tsx` e `src/app/(admin)/admin/pages/[id]/page.tsx`):**
  - Rastrear estado `isDirty` no inspetor: registrar listener `beforeunload` e pedir confirmação antes de trocar de bloco selecionado ou fechar o inspetor com alterações não salvas.
  - Pilha local de **Undo / Redo** (`Ctrl+Z` / `Ctrl+Shift+Z`) para edições no inspetor e ordenação.
  - Alternador de viewport (**Desktop / Tablet / Mobile**) no canvas/preview para validar responsividade antes de publicar.
  - Passar `canEditRawJson={hasPermission(auth, "settings.manage")}` da página server-side para ocultar a aba **"JSON Avançado"** de editores comuns.
- **Testes & Critérios de Aceite:**
  - Usuário com papel `EDITOR` não vê a aba JSON; alterações não salvas disparam alerta ao tentar sair; Undo/Redo reverte dados editados no bloco atual.

---

### W2-03 — Telas `/admin/users`, `/admin/audit`, `/admin/settings` e Sidebar Filtrada por RBAC

- **Objetivo:** Expor o sistema completo de RBAC e Auditoria que já existe no banco e separar configurações institucionais de configurações técnicas de SEO.
- **O que já existe no backend:** Permissões `users.read`, `users.manage`, `audit.read`, `settings.manage` em [permissions.ts](file:///home/feijao/projetos/moinhocms/src/modules/auth/permissions.ts); `AuditLog`; `Password` helpers em `src/lib/security/password.ts`.
- **Backend / API:**
  - Criar `src/modules/users/service.ts` + `/api/admin/users/route.ts`, `/api/admin/users/[membershipId]/route.ts`, `/api/admin/roles/route.ts` (exigindo `users.read`/`users.manage`; criação de usuário com senha inicial segura ou reset, troca de papel/status dentro do tenant, trava impedindo suspender/rebaixar o último `TENANT_ADMIN` ativo do tenant, registro em `AuditLog`).
  - Criar `GET /api/admin/audit` (exigindo `audit.read`, filtros por `action`, `resource`, `actorUserId`, paginação limitada a 100).
  - Estender `updateSiteSettingsSchema` em [seo/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/seo/service.ts) para suportar `tagline`, `whatsappNumber`, `logoMediaId`, `socialLinks` e `leadNotificationEmail`.
- **UI:**
  - Criar `/admin/users`, `/admin/audit` e `/admin/settings` (identidade visual/logo, tagline, contatos, WhatsApp, redes sociais e e-mail receptor de leads).
  - Atualizar [admin-shell.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/admin-shell.tsx) e [admin-sidebar-nav.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/admin-sidebar-nav.tsx) para receber `permissions: string[]` e exibir somente os links permitidos para o usuário autenticado.
- **Testes & Critérios de Aceite:**
  - Usuário `COMMERCIAL` vê apenas Dashboard, Equipamentos (leitura) e Leads; tentativa de desativar o último `TENANT_ADMIN` retorna 409; operações de usuário e consulta de auditoria respeitam isolamento por `tenantId`.

---

### W2-04 — Integridade de Slugs, Redirects e Dependências

- **Objetivo:** Evitar links quebrados (404) ao alterar slugs ou excluir mídias/páginas em uso.
- **Backend / API:**
  - Em `updatePage`, `updateProduct` e `updateArticle`, aceitar `createRedirectOnSlugChange?: boolean`: quando conteúdo `PUBLISHED` tiver slug alterado e a flag estiver ativa, criar `Redirect` `301` da rota antiga para a nova na mesma transação.
  - Em `createRedirect` ([seo/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/seo/service.ts)), percorrer cadeias de redirecionamento ativas do tenant (até profundidade 10) para impedir **ciclos indiretos** (`A → B → A`).
  - Consultar `resolveActiveRedirect` também em `/equipamentos/[slug]` e `/conteudos/[slug]` caso o produto/artigo não seja encontrado, antes de retornar `notFound()`.
  - Criar `getMediaAssetUsage(tenantId, assetId)` (`GET /api/admin/media/[id]/usage`) checando `ProductImage`, `ProductDocument`, `Article.coverImageId`, `Banner`, `ProjectCase`, `SiteSetting.logoMediaId` e referências em `PageSection.data`; e `getPageUsage(tenantId, pageId)` (`GET /api/admin/pages/[id]/usage`) checando `MenuItem`.
- **UI:**
  - Ao salvar alteração de slug em página/produto/artigo `PUBLISHED`, exibir confirmação perguntando se deseja criar o redirect `301` automático.
  - Em [media-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/media-manager.tsx) e [pages-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/pages-manager.tsx), consultar o endpoint de uso antes de confirmar exclusão e listar exatamente onde o item está sendo usado.
- **Testes & Critérios de Aceite:**
  - Ciclo indireto `A → B → A` é rejeitado com `400`; alterar slug publicado com confirmação cria `301` funcional; exclusão de mídia usada lista dependências.

---

### W2-05 — Dashboard Operacional Real

- **Objetivo:** Evoluir [src/app/(admin)/admin/page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(admin)/admin/page.tsx) de contadores estáticos para um painel de ação diária.
- **Backend / UI:**
  - Adicionar bloco **Pendências Operacionais** com queries reais filtradas por `tenantId`:
    - Leads com status `NEW` aguardando contato.
    - Equipamentos `PUBLISHED` sem imagem (`images: { none: {} }`) ou sem categoria (`categoryId: null`).
    - Artigos `PUBLISHED` sem `coverImageId`.
    - Páginas com `hasUnpublishedChanges = true`.
  - Adicionar bloco **Atividades Recentes** (últimos 8 registros de `AuditLog` com ator, ação e horário, visível apenas com `audit.read`).
  - Filtrar KPIs e Ações Rápidas conforme `auth.permissions`.
- **Testes & Critérios de Aceite:**
  - Criar um lead `NEW` ou produto publicado sem foto incrementa a pendência correspondente com link direto para correção.

---

### W2-06 — Copiloto IA Legível e Integrado nos Editores

- **Objetivo:** Tornar as respostas da IA utilizáveis sem ler JSON cru e aproximar o assistente de onde o editor trabalha.
- **UI:**
  - Refatorar a lista de gerações em [ai-copilot-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/ai-copilot-manager.tsx): substituir `<pre>{JSON.stringify(...)}</pre>` por cartões formatados por `taskType` (título, subtítulo, lista de FAQ, texto, avisos) com botão **"Copiar"** por campo e visualização comparativa quando houver `originalText`.
  - Criar `src/components/admin/ai-assist-button.tsx` (exibido quando `hasPermission(auth, "ai.use")` e `AIProviderConfig.isEnabled`): atalhos contextuais em `seo-fields-panel.tsx` (`seo_metadata`), [products-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/products-manager.tsx) (`product_description` enviando as `specifications` já preenchidas como `confirmedFacts`) e [articles-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/articles-manager.tsx) (`article_outline`), abrindo revisão humana antes de aplicar ao rascunho.
- **Testes & Critérios de Aceite:**
  - Guardrails anti-invenção mantidos intactos; sugestão nunca salva/publica automaticamente sem ação explícita do usuário.

---

### W2-07 — Agendamento Confiável de Publicação (`SCHEDULED`)

- **Objetivo:** Ativar na prática o status `SCHEDULED` e `scheduledFor` já previstos no schema e nos serviços.
- **Schema / Env:** Adicionar `CRON_SECRET` opcional (mínimo 32 caracteres) em [env/index.ts](file:///home/feijao/projetos/moinhocms/src/lib/env/index.ts).
- **Backend / API:**
  - Criar serviço idempotente `publishDueScheduledContent(now = new Date())` que busca `Page` e `Article` com `status = SCHEDULED` e `scheduledFor <= now`, publica (criando `PageRevision` + `publishedRevisionId` no caso de `Page`) e registra `AuditLog` (`scheduler.publish`).
  - Criar endpoint `POST /api/internal/cron/publish-scheduled` protegido por header `Authorization: Bearer ${CRON_SECRET}` validado com `crypto.timingSafeEqual`.
- **UI:**
  - Adicionar opção "Agendar publicação" com seletor de data/hora (`America/Sao_Paulo`) nos gerenciadores de Páginas e Artigos, exibindo badge com a data programada.
- **Testes & Critérios de Aceite:**
  - Reprocessar o endpoint cron após publicação não duplica revisões nem gera erro; chamada sem `CRON_SECRET` válido retorna `401`.

---

## 4. Riscos Técnicos, Mitigações e Padrão de Verificação

| Risco | Mitigação no Plano |
|---|---|
| **Hydration mismatch no Tiptap com React 19 / Next 16** | Inicializar `useEditor` com `immediatelyRender: false` e manter `sanitizeRichHtml` no servidor como fonte única de segurança. |
| **CSP bloqueando GA4 / GTM (`W1-04`)** | Atualizar [headers.ts](file:///home/feijao/projetos/moinhocms/src/lib/security/headers.ts) junto com `analytics-scripts.tsx` e cobrir em `headers.test.ts`; validar IDs por regex (`^G-` / `^GTM-`). |
| **Páginas já publicadas ficarem vazias após `W2-01`** | `publishedRevisionId` opcional com fallback automático para `listPageSections` até a próxima publicação explícita. |
| **Tenant ficar sem administrador (`W2-03`)** | Trava transacional impedindo desativar ou rebaixar o último `TENANT_ADMIN` ativo do tenant. |
| **CSV Formula Injection em `W1-06`** | Sanitizar células iniciadas por `=`, `+`, `-`, `@`, `\t`, `\r` na geração do CSV e auditar exportações. |
| **Falha de SMTP impedir envio de orçamento (`W1-06`)** | Persistir o lead primeiro e disparar o e-mail em bloco isolado com log de erro sem derrubar a resposta `201` ao visitante. |

### Checklist de Aceite por Tarefa Concluída

1. Isolamento por `tenantId` e verificação de permissão (`requirePermission`) em todos os novos endpoints.
2. Estados de carregamento, sucesso, vazio e erro tratados na UI, mantendo padrão visual do painel (`#241F21`, `#F58321`, `#F2F3F4`).
3. Testes unitários/serviço cobrindo regras de negócio e casos cross-tenant.
4. `pnpm check` (`lint`, `typecheck`, `format:check`, `test`) e `pnpm build` passando sem erros.
5. Atualização de [PROGRESS.md](file:///home/feijao/projetos/moinhocms/docs/PROGRESS.md) ao concluir cada entrega.


# Relatório Pós-Ondas 1 e 2 (Fases 09 e 10) — Pendências e Auditoria Front ↔ Back

> **Data:** 2026-12-05
> **Baseline verificado:** `pnpm check` (ESLint 0, TypeScript 0, Prettier OK, Vitest 31 suites / 56 testes passando) + `pnpm build` (Next.js 16.5.0, 55/55 rotas compiladas).
> **Escopo concluído:** Todas as 6 tarefas da **Fase 09 (Onda 1 — Usabilidade)** (`09-01`..`09-06`) e todas as 7 tarefas da **Fase 10 (Onda 2 — Governança)** (`10-01`..`10-07`).

---

## 1. Resumo das Entregas (Fases 09 e 10)

- **Mídia e Media Picker (`09-01`):** `MediaPickerModal` reutilizável (imagem/PDF, single/múltiplo, busca, upload inline) integrado em Page Builder, Produtos, Artigos, Campanhas, SEO (`ogImageUrl`) e Logotipo; Biblioteca de Mídia com grade/lista, thumbnails, drag-and-drop múltiplo, edição inline de `altText` e copiar URL.
- **Rich Text & CRUDs Completos (`09-02`):** Editor Tiptap (`RichTextEditor`) alinhado à allowlist de `sanitizeRichHtml` em Artigos, Produtos, Cases e bloco `rich_text`; edição/exclusão de artigos + CRUD de `ArticleCategory`; edição de categorias de produto + galeria de imagens + fichas PDF (`ProductImage`/`ProductDocument`); `duplicatePage` corrigido para clonar `PageSection`.
- **SEO por Entidade (`09-03`):** `SeoFieldsPanel` com contadores, preview SERP/social, canonical, OG image, index/follow e alertas objetivos em Páginas, Page Builder, Produtos e Artigos.
- **Home 100% Dinâmica, GA4/GTM, WhatsApp e Banners (`09-04`):** Migration 1 (`whatsappNumber`, `logoMediaId`, `leadNotificationEmail`, LGPD em `Lead`); bloco `articles_grid` (15 tipos de seção); `PageSectionsRenderer` conectado a dados reais (`products_grid`, `categories_grid`, `project_cases`, `articles_grid`); Home (`/`) renderizada integralmente pelas seções da página `home` + banners `home-top`/`home-mid`; `AnalyticsScripts` (GA4/GTM) + CSP atualizada; WhatsApp hardcoded removido.
- **Menus (`09-05`):** Gestão de `header` e `footer` com drag-and-drop, `↑`/`↓`, `openInNewTab` e seletor de páginas/rotas internas.
- **Leads (`09-06`):** Triagem com data de criação, drawer de notas, atalhos WhatsApp/e-mail, exportação CSV (com neutralização de fórmulas + `AuditLog`), honeypot, checkbox LGPD e notificação SMTP não-bloqueante (`nodemailer`).
- **Revisões & Rascunho/Publicado (`10-01`):** Migration 2 (`publishedRevisionId`, `hasUnpublishedChanges`); site público lê o snapshot publicado congelado enquanto o Page Builder edita o rascunho; botão "Publicar alterações" e drawer "Histórico de Versões" com restauração.
- **Ergonomia do Page Builder (`10-02`):** Proteção contra perda de dados (`isDirty` + `beforeunload` + confirmação), Undo/Redo (`Ctrl+Z`/`Ctrl+Shift+Z`), switcher de viewport (`Desktop`/`Tablet`/`Mobile`) e restrição da aba JSON a `settings.manage`.
- **Governança e RBAC na UI (`10-03`):** Telas `/admin/users` (com proteção transacional do último `TENANT_ADMIN`), `/admin/audit`, `/admin/settings` e sidebar filtrada por `auth.permissions`.
- **Integridade de URLs e Dependências (`10-04`):** Redirect 301 automático em troca de slug (páginas, produtos, artigos), prevenção de ciclos indiretos, `resolveActiveRedirect` em `/[slug]`, `/equipamentos/[slug]` e `/conteudos/[slug]`, e alertas de uso antes de excluir mídia ou arquivar/excluir página.
- **Dashboard & Copiloto IA (`10-05` e `10-06`):** Dashboard com Pendências Operacionais, Atividades Recentes e filtros RBAC; Copiloto IA com cards legíveis por campo + botão copiar + `AiAssistButton` contextual integrado ao `SeoFieldsPanel`.
- **Agendamento & Cron (`10-07`):** Suporte a `SCHEDULED` + `scheduledFor` em páginas e artigos, `publishDueScheduledContent` idempotente e endpoint `/api/internal/cron/publish-scheduled` autenticado via `CRON_SECRET` (`timingSafeEqual`).

---

## 2. O que ainda está pendente no sistema

### 2.1 Pendências Técnicas / Funcionais (Próximas Ondas — Onda 3+)
1. **Troca de senha / Esqueci minha senha (Auth Self-Service):**
   - Ainda não existe fluxo de "Esqueci minha senha" por e-mail nem tela de "Alterar minha senha" para o usuário logado.
2. **Gestão de Domínios e Multi-tenant na UI:**
   - As permissões `tenants.manage` e `domains.manage` e os modelos `Tenant`/`Domain` existem no banco e em `src/modules/domains/`, mas não há tela `/admin/domains` ou painel de Super Admin (`isPlatformAdmin`) para cadastrar/verificar domínios ou criar novos tenants pela UI.
3. **Storage em Nuvem (S3/R2) para Produção:**
   - O adapter atual (`src/lib/storage`) suporta disco local (`local`). Para deploys stateless/serverless (ex.: Vercel/ECS multi-réplica), é necessário implementar o adapter S3/R2 conforme planejado no `MEDIA_STORAGE_DRIVER`.
4. **Agendamento de Cron no Ambiente de Produção:**
   - O endpoint `POST /api/internal/cron/publish-scheduled` está pronto e protegido por `CRON_SECRET`, mas precisa ser disparado por um agendador externo (cron do host, GitHub Actions, Vercel Cron ou Cloud Scheduler) a cada 1–5 minutos.
5. **Testes E2E com Playwright no Browser Real:**
   - Temos 56 testes unitários e de integração (Vitest + PostgreSQL real), mas ainda não há suíte E2E Playwright cobrindo fluxos completos no navegador (login → Page Builder → publicar → conferir site público).
6. **Upload/Edição de Imagem com Crop/Resize Automático (Sharp):**
   - O upload valida magic bytes e MIME, mas não gera variantes otimizadas WebP/AVIF nem thumbnails redimensionadas no servidor.
7. **Paginação Real no Admin:**
   - Listagens de páginas, produtos, artigos, mídia, leads e auditoria usam `take` fixo (50–100 itens). Para catálogos maiores, convém adicionar paginação cursor-based na API e na UI.

### 2.2 Pendências de Conteúdo Real & Infraestrutura (Moinho Máquinas)
1. **Dados Institucionais Reais no Painel `/admin/settings`:**
   - Cadastrar telefone oficial, WhatsApp real (`5549...`), e-mail comercial, endereço completo, links de redes sociais, `leadNotificationEmail` e logotipo oficial (quando houver versão final).
2. **Credenciais de Produção (`.env`):**
   - Configurar `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` para alertas reais de leads.
   - Configurar `CRON_SECRET` para publicação agendada.
   - Configurar `GA4` (`G-...`) / `GTM` (`GTM-...`) em `/admin/seo` quando os containers forem criados.
   - Configurar chave criptografada do provedor de IA (OpenAI/Gemini) em `/admin/ai` se desejar usar LLM externo além do modo `editorial_assist`.
3. **Catálogo e Conteúdo Real:**
   - Substituir itens de seed ilustrativos por especificações técnicas reais, fotos reais dos equipamentos e fichas técnicas em PDF oficiais da Moinho Máquinas.

---

## 3. Auditoria de Divergências: Front-end → Back-end

Verificação de **todas** as chamadas `fetch("/api/...")` em `src/components/` contra as rotas registradas em `src/app/api/`:

| Situação | Detalhe | Impacto |
|---|---|---|
| **Endpoints inexistentes** | **0 divergências.** (A única divergência detectada durante a auditoria — `settings-manager.tsx` chamando `/api/admin/site-settings` — foi corrigida para `/api/admin/seo/settings`.) | Nenhum |
| **Checkbox opcional de redirect no UI de edição de slug** | O backend (`updatePage`, `updateProduct`, `updateArticle`) aceita `createRedirectOnSlugChange?: boolean` (padrão `true` quando publicado). A UI hoje não exibe um checkbox explícito para desmarcar — cria o 301 automaticamente sempre que uma entidade publicada muda de slug. | Baixo (comportamento seguro por padrão; pode-se adicionar checkbox opcional se editores quiserem desabilitar em casos pontuais). |
| **Botão `AiAssistButton` contextual** | Está integrado automaticamente em `SeoFieldsPanel` (cobrindo Páginas, Page Builder, Produtos e Artigos para `seo_metadata`). Ainda não há um botão dedicado ao lado da descrição do produto (`product_description`) e do corpo do artigo (`article_draft`) dentro dos drawers — para esses dois tipos, o editor usa `/admin/ai`. | Baixo (funcionalidade completa existe em `/admin/ai`; integração direta nos campos de corpo é melhoria rápida). |
| **Campo `scheduledFor` ao reabrir edição de artigo agendado** | Em `articles-manager.tsx`, `openEditDrawer` seleciona `status = "SCHEDULED"` corretamente, mas inicializa `scheduledFor` como `""` em vez de pré-preencher a data agendada atual (exigindo reinformar a data se salvar mantendo `SCHEDULED`). | Baixo (ajuste simples de 3 linhas). |

---

## 4. Auditoria de Divergências: Back-end → Front-end

Verificação de **todos** os modelos do `prisma/schema.prisma`, campos e rotas de API que existem no backend mas **ainda não estão expostos ou são parcialmente consumidos** pelo front-end (Admin ou Público):

### 4.1 Modelos / Funcionalidades no Backend sem Tela no Admin
| Recurso no Backend | Onde existe | Status no Front-end |
|---|---|---|
| **Domínios (`Domain`)** | `prisma/schema.prisma` + `src/modules/domains/` | Sem tela `/admin/domains` nem rotas `/api/admin/domains`. Gerenciado apenas via seed/banco. |
| **Multi-tenant (`Tenant` / `isPlatformAdmin`)** | `prisma/schema.prisma` + `src/modules/tenants/` | Sem tela de gestão de tenants nem seletor de troca de tenant para usuários com múltiplos `Membership`. |
| **Promoções (`Promotion`) no Site Público** | CRUD completo no Admin (`/admin/campaigns` + `/api/admin/promotions`) e tabela `Promotion` no banco. | **Divergência relevante:** As promoções podem ser cadastradas no Admin, mas **não há bloco ou faixa no site público** renderizando `Promotion` ativas (apenas `Banner` e `ProjectCase` são renderizados no público). |
| **Hierarquia de Categorias (`ProductCategory.parentId` e `seoTitle`/`seoDescription`)** | `ProductCategory` suporta `parentId`, `position`, `seoTitle`, `seoDescription` no banco e na API. | A UI em `products-manager.tsx` expõe apenas `name` e `slug` para categorias de produto (não expõe categoria pai, posição nem SEO da categoria). |
| **Submenus aninhados (`MenuItem.parentId`)** | `MenuItem` suporta `parentId` no schema Prisma. | Tanto `menus-manager.tsx` quanto `PublicSiteShell` operam com lista plana de 1 nível (sem dropdowns de submenus). |
| **Mídia privada (`MediaAsset.visibility = PRIVATE`)** | Enum `MediaVisibility` (`PUBLIC` / `PRIVATE`) no banco e na API `/api/media/[id]`. | A UI de upload (`media-manager.tsx` e `media-picker.tsx`) envia tudo como `PUBLIC` (não expõe seletor de visibilidade). |
| **SEO em `ProjectCase` e `Product` (`canonicalUrl` / `ogImageUrl`)** | `Product` tem `seoTitle`, `seoDescription`, `robotsIndex`, `robotsFollow` (já expostos). `ProjectCase` não tem página individual `/projetos/[slug]` no site público (apenas listagem `/projetos`). | `ProjectCase.slug` e `ProjectCase.contentSanitized` são exibidos de forma resumida em `/projetos`, sem rota de detalhe `/projetos/[slug]`. |
| **Redes sociais (`SiteSetting.socialLinks`) no Rodapé Público** | Salvas via `/admin/settings` em `SiteSetting.socialLinks` (`instagram`, `linkedin`, `youtube`, `facebook`). | **Divergência relevante:** `loadPublicSiteContext()` carrega `settings.socialLinks`, mas `PublicSiteShell` ainda não renderiza os ícones/links de redes sociais no rodapé público. |
| **API `GET /api/admin/roles` e `GET /api/auth/me` / `POST /api/auth/refresh`** | Implementadas no backend. | `roles` é carregado via Server Component em `/admin/users` (não precisa de fetch client); `refresh` é usado apenas se implementado um interceptor de renovação silenciosa de sessão no client. |
| **API `POST /api/admin/pages/[id]/status` (`ARCHIVED`)** | Backend suporta arquivamento explícito via `/status` e via `DELETE` (para páginas publicadas). | Coberto pela UI via botão "Arquivar" (chama `DELETE`) e filtro `ARCHIVED`. |

---

## 5. Recomendações Prioritárias para uma Eventual Onda 3 (Quick Wins)

Se desejar zerar 100% das divergências Back → Front identificadas acima com esforço baixo:
1. Renderizar `socialLinks` no rodapé de `PublicSiteShell` (15 min).
2. Exibir `Promotion` ativas em um banner/faixa na página `/equipamentos` ou criar seção `promotions` no Page Builder (30 min).
3. Pré-preencher `scheduledFor` ao editar artigo agendado em `articles-manager.tsx` + adicionar `AiAssistButton` direto no corpo de Produtos e Artigos (20 min).
4. Criar rota de detalhe `/projetos/[slug]` para exibir o conteúdo completo (`contentSanitized`) de cada case industrial (30 min).
5. Adicionar tela `/admin/domains` + troca de senha do usuário logado (Onda 3).


# Plano de Ação — Correção Total das Pendências e Divergências Front ↔ Back (Ondas 3 e 4)

> **Origem:** [relatorio-pos-ondas-1-2.md](file:///home/feijao/projetos/moinhocms/docs/relatorio-pos-ondas-1-2.md)
> **Objetivo:** Zerar 100% das divergências **Front → Back** e **Back → Front** e resolver todas as pendências técnicas estruturais para operação em produção, mantendo zero regressão sobre o baseline atual (`pnpm check` + `pnpm build` verdes).
> **Organização:** Dividido em **Fase 11 (Onda 3 — Fechamento 100% Front ↔ Back)** e **Fase 12 (Onda 4 — Infraestrutura de Produção, Self-Service, Multi-Tenant & E2E)**.

---

## Matriz de Rastreabilidade (Relatório → Plano de Ação)

| Origem no Relatório | Item Identificado | Tarefa no Plano |
|---|---|---|
| **Back → Front** | `SiteSetting.socialLinks` não renderizado no rodapé público | `11-01` |
| **Back → Front** | `Promotion` cadastrável no Admin mas ausente no site público | `11-01` |
| **Back → Front** | `ProjectCase` sem página individual `/projetos/[slug]` (e redirect 301) | `11-01` |
| **Front → Back** | `scheduledFor` não pré-preenchido ao editar artigo agendado | `11-02` |
| **Front → Back** | `AiAssistButton` ausente ao lado do corpo de Produtos (`product_description`) e Artigos (`article_draft`) | `11-02` |
| **Front → Back** | Checkbox opcional `createRedirectOnSlugChange` na edição de slug (Páginas, Produtos, Artigos) | `11-02` |
| **Back → Front** | `ProductCategory` sem UI para `parentId`, `position`, `seoTitle`, `seoDescription` | `11-03` |
| **Back → Front** | `MenuItem.parentId` (submenus/dropdowns) não exposto no Admin nem no `PublicSiteShell` | `11-03` |
| **Back → Front** | `MediaAsset.visibility` (`PUBLIC` / `PRIVATE`) não exposto na UI de upload/mídia | `11-03` |
| **Pendência Técnica** | Paginação cursor-based real nas listagens do Admin (Páginas, Produtos, Artigos, Mídia, Leads, Auditoria) | `11-04` |
| **Pendência Técnica** | Auth Self-Service: "Alterar minha senha" + "Esqueci minha senha" (token por e-mail SMTP) | `12-01` |
| **Pendência Técnica + Back → Front** | Gestão de Domínios (`/admin/domains`) e Multi-tenant (`/admin/tenants` + seletor de tenant para `isPlatformAdmin` / múltiplos `Membership`) | `12-02` |
| **Pendência Técnica** | Storage S3/R2 (`MEDIA_STORAGE_DRIVER=s3`) + processamento de imagem server-side (Sharp WebP/thumbnails) + documentação/workflow do Cron externo | `12-03` |
| **Pendência Técnica** | Suíte E2E Playwright cobrindo fluxos críticos no navegador real | `12-04` |
| **Pendência de Negócio / Infra** | Dados reais da Moinho, `.env` de produção (`SMTP_*`, `CRON_SECRET`, GA4/GTM, LLM) e catálogo oficial | Checklist de Go-Live (Seção 4) |

---

## Fase 11 — Onda 3: Fechamento 100% Front ↔ Back e Ergonomia (Estimativa: 4 blocos)

### Tarefa `11-01` — Site Público Completo: Redes Sociais, Promoções e Detalhe de Cases (`/projetos/[slug]`)
**Resolve:** 3 divergências **Back → Front** de maior impacto visível ao visitante.

1. **Redes Sociais no Rodapé (`PublicSiteShell`):**
   - Passar `socialLinks` de `loadPublicSiteContext()` (`src/modules/public/site-context.ts`) para `PublicSiteShell` (`src/components/public/site-shell.tsx`).
   - Renderizar ícones/links clicáveis (`Instagram`, `LinkedIn`, `YouTube`, `Facebook`) com `rel="noopener noreferrer"` e `target="_blank"` somente para URLs válidas (`https://`) cadastradas em `/admin/settings`.
   - Atualizar todas as páginas públicas que instanciam `PublicSiteShell` (ou consolidar o repasse via um helper `shellPropsFromContext(ctx)` para evitar futuras omissões entre rotas!).
2. **Promoções Ativas no Site Público (`Promotion`):**
   - Expor `getActivePromotions(tenantId)` (já existe ou complementar em `src/modules/campaigns/service.ts` filtrando `isActive: true` + janela `startsAt`/`endsAt`).
   - Renderizar faixa/destaque de promoções ativas em `/equipamentos` (`src/app/(public)/equipamentos/page.tsx`) e adicionar seção opcional ou suporte no `PageSectionsRenderer` (ex.: banner promocional ou card de destaque com CTA e validade).
3. **Página Individual de Projeto/Case (`/projetos/[slug]`):**
   - Criar `src/app/(public)/projetos/[slug]/page.tsx` com `<Suspense>`, `generateMetadata`, JSON-LD (`BreadcrumbList` + `Article`/`WebPage`), imagem de capa, cliente/local/segmento, conteúdo completo sanitizado (`contentSanitized`) e CTA para orçamento.
   - Linkar cada card de `/projetos` (`src/app/(public)/projetos/page.tsx`) para `/projetos/${project.slug}`.
   - Incluir projetos publicados no `sitemap.xml` (`src/modules/seo/sitemap.ts`) e checar `resolveActiveRedirect` antes de `notFound()`.

**Critérios de aceite:**
- Redes sociais salvas em `/admin/settings` aparecem no rodapé de todas as páginas públicas.
- Promoção ativa cadastrada em `/admin/campaigns` aparece em `/equipamentos` e desaparece fora da vigência.
- `/projetos/[slug]` renderiza o case completo com SEO/JSON-LD e aparece no `sitemap.xml`.

---

### Tarefa `11-02` — Paridade Editorial Front → Back: Agendamento, IA Contextual e Redirect Opcional
**Resolve:** Todas as 3 pequenas divergências **Front → Back** listadas no relatório.

1. **Pré-preenchimento de `scheduledFor` em Artigos:**
   - Em `src/components/admin/articles-manager.tsx`, converter `article.scheduledFor` (ISO) para o formato `YYYY-MM-DDTHH:mm` local ao abrir `openEditDrawer`, e exibir badge com data/hora agendada na tabela de artigos (igual a páginas).
2. **IA Contextual nos Campos de Conteúdo (`AiAssistButton`):**
   - Em `src/components/admin/products-manager.tsx`: adicionar `AiAssistButton` (`taskType="product_description"`) ao lado da descrição/resumo do equipamento, enviando nome, categoria e especificações confirmadas como `confirmedFacts`, e aplicando `summary`/`descriptionHtml` no formulário após revisão humana.
   - Em `src/components/admin/articles-manager.tsx`: adicionar `AiAssistButton` (`taskType="article_draft"`) ao lado do título/corpo do artigo, aplicando `excerpt`/`bodyHtml` no `RichTextEditor` após revisão humana.
3. **Controle Explícito de Redirect 301 em Troca de Slug:**
   - Em `pages-manager.tsx`, `page-builder-editor.tsx` (drawer Config & SEO), `products-manager.tsx` e `articles-manager.tsx`: quando a entidade já estiver `PUBLISHED` e o usuário alterar o campo `slug`, exibir um checkbox marcado por padrão: `"Criar redirecionamento 301 automático da URL antiga para a nova"` enviando `createRedirectOnSlugChange`.

**Critérios de aceite:**
- Editar um artigo `SCHEDULED` mantém a data original preenchida no input `datetime-local`.
- Editor consegue gerar e aplicar sugestões de IA diretamente no drawer de Produto e Artigo sem sair da tela.
- Desmarcar o checkbox de redirect ao trocar slug de item publicado não cria registro em `Redirect`.

---

### Tarefa `11-03` — Exposição Total dos Campos do Schema no Admin: Categorias, Submenus e Mídia Privada
**Resolve:** 3 divergências **Back → Front** de campos já modelados no Prisma.

1. **Categorias de Produto Completas (`ProductCategory`):**
   - Em `src/components/admin/products-manager.tsx` (e modal/drawer de categoria): expor `parentId` (seletor de categoria pai evitando auto-referência), `position` (ordem numérica), `description`, `seoTitle` e `seoDescription`.
   - Em `/equipamentos` (`src/app/(public)/equipamentos/page.tsx`): respeitar `position` na ordenação dos filtros de categoria e exibir hierarquia quando houver subcategorias.
2. **Submenus de 2 Níveis (`MenuItem.parentId`):**
   - Atualizar `src/modules/menus/service.ts` e `/api/admin/menus` para aceitar `parentId` (validando que pertence ao mesmo menu e limitando a 1 nível de aninhamento para evitar profundidade infinita).
   - Em `src/components/admin/menus-manager.tsx`: permitir escolher "Item pai (opcional)" para agrupar links em dropdown no `header`.
   - Em `src/components/public/site-shell.tsx` e `mobile-nav.tsx`: renderizar itens filhos como dropdown acessível (`aria-expanded`, teclado/hover) no desktop e accordion no mobile.
3. **Visibilidade de Mídia (`MediaAsset.visibility`):**
   - Em `src/components/admin/media-manager.tsx`: adicionar seletor `Pública` / `Privada` no upload e badge visual `Privada` nos cards/linhas, além de permitir alternar visibilidade via `PATCH /api/admin/media/[id]` (atualizando `updateMediaAsset` em `src/modules/media/service.ts`).
   - Garantir que `MediaPickerModal` (usado para conteúdo público) filtre apenas mídias `PUBLIC` por padrão (ou alerte se selecionar privada).

**Critérios de aceite:**
- Categorias de produto suportam pai/filho, ordem e SEO pela UI.
- Menus `header` renderizam dropdowns acessíveis quando há `parentId`.
- Mídias `PRIVATE` só abrem para usuários autenticados do mesmo tenant (`/api/media/[id]`) e são identificadas na biblioteca.

---

### Tarefa `11-04` — Paginação Real nas Listagens Administrativas
**Resolve:** Limite fixo (`take: 50–100`) nas listagens do Admin.

1. **Padronizar contrato de paginação nas APIs Admin:**
   - Adicionar suporte opcional a `cursor` e `limit` (retornando `{ items, nextCursor, total }`) em `listPages`, `listProducts`, `listArticles`, `listMediaAssets`, `listLeads` e `listAuditLogs` (mantendo retrocompatibilidade com os campos atuais).
2. **UI "Carregar mais" / Paginação:**
   - Adicionar botão `"Carregar mais"` com contador (`Exibindo X de Y`) em `pages-manager.tsx`, `products-manager.tsx`, `articles-manager.tsx`, `media-manager.tsx`, `leads-manager.tsx` e `audit-viewer.tsx`.

**Critérios de aceite:**
- Tenants com > 100 registros em qualquer módulo conseguem navegar por toda a base sem truncamento silencioso.

---

## Fase 12 — Onda 4: Self-Service, Multi-Tenant/Domínios, Infra de Produção & E2E (Estimativa: 4 blocos)

### Tarefa `12-01` — Auth Self-Service: Alteração e Recuperação de Senha
**Resolve:** Pendência de gestão de credenciais sem intervenção manual no banco.

1. **Migration Prisma (`PasswordResetToken`):**
   - Tabela `PasswordResetToken` (`id`, `userId`, `tokenHash` SHA-256 único, `expiresAt`, `usedAt`, `createdAt`).
2. **Fluxo "Alterar minha senha" (logado):**
   - Endpoint `POST /api/auth/change-password` (CSRF + sessão ativa + valida senha atual + força mínima + revoga outras sessões + `AuditLog`).
   - Seção "Minha Conta / Segurança" acessível pelo rodapé da sidebar (`AdminSidebarNav` → `/admin/account`).
3. **Fluxo "Esqueci minha senha" (público):**
   - Endpoints `POST /api/auth/forgot-password` (rate-limited, resposta genérica 200 sem enumerar e-mails, envia link via `src/lib/mail/smtp.ts`) e `POST /api/auth/reset-password` (valida token hash + expiração + marca `usedAt` + revoga sessões).
   - Telas `/admin/forgot-password` e `/admin/reset-password` linkadas a partir de `/admin/login`.

**Critérios de aceite:**
- Usuário consegue trocar a própria senha logado e redefinir senha esquecida via e-mail sem vazar existência de conta; testes de integração cobrindo expiração, uso único e revogação de sessões.

---

### Tarefa `12-02` — Gestão de Domínios (`/admin/domains`) e Multi-Tenant na UI
**Resolve:** Permissões `domains.manage` e `tenants.manage` sem tela administrativa.

1. **Gestão de Domínios do Tenant (`/admin/domains`):**
   - Endpoints `GET/POST /api/admin/domains`, `PATCH/DELETE /api/admin/domains/[id]` (protegidos por `domains.manage`, CSRF, validação de hostname via `src/modules/domains/hostname.ts`, bloqueio de remoção do único domínio `ACTIVE` primário).
   - Tela `/admin/domains` (`domains-manager.tsx`) + link na sidebar em **Governança** (visível apenas para quem possui `domains.manage`).
2. **Troca de Tenant e Painel Platform Admin:**
   - Endpoint `POST /api/auth/switch-tenant` para usuários com mais de 1 `Membership` ativo (atualiza `Session.activeTenantId` + novo JWT + `AuditLog`).
   - Seletor discreto de tenant no cabeçalho de `AdminShell` exibido apenas quando o usuário possui > 1 tenant.
   - Tela `/admin/tenants` (restrita a `isPlatformAdmin` + `tenants.manage`) para criar novos tenants com roles padrão e domínio inicial.

**Critérios de aceite:**
- Admin do tenant consegue adicionar/ativar/definir domínio primário sem SQL manual.
- Usuário multi-tenant alterna de contexto sem vazar dados entre tenants (testado em Vitest).

---

### Tarefa `12-03` — Storage S3/R2, Otimização de Imagens (Sharp) e Agendamento de Cron
**Resolve:** Prontidão para deploy stateless/nuvem e performance de mídia.

1. **Adapter S3/R2 (`src/lib/storage/s3.ts`):**
   - Implementar `StorageAdapter` compatível com AWS S3 / Cloudflare R2 / MinIO via `@aws-sdk/client-s3`, ativado quando `MEDIA_STORAGE_DRIVER=s3` (variáveis opcionais `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` no `src/lib/env/index.ts` e `.env.example`).
   - Manter `local` como default para dev/VPS single-node.
2. **Otimização de Imagens no Upload (`sharp`):**
   - Para uploads de imagem (`image/jpeg`, `image/png`, `image/webp`), limitar dimensão máxima configurável (ex.: 2400px), remover metadados EXIF sensíveis (GPS/câmera) e opcionalmente converter/otimizar mantendo qualidade alta; manter SVG/PDF intocados (SVG continua bloqueado).
3. **Configuração de Cron Documentada:**
   - Adicionar exemplo pronto de acionamento do `POST /api/internal/cron/publish-scheduled` para `crontab` Linux, Docker/Coolify e `vercel.json` / GitHub Actions em `docs/operacao-producao.md`.

**Critérios de aceite:**
- `MEDIA_STORAGE_DRIVER=local` e `s3` compartilham a mesma interface `StorageAdapter` com testes unitários (mock S3).
- Imagens enviadas têm EXIF removido automaticamente.

---

### Tarefa `12-04` — Suíte E2E Playwright (Fluxos Críticos no Navegador Real)
**Resolve:** Ausência de testes end-to-end automatizados em browser real.

1. **Setup Playwright (`playwright.config.ts` + script `pnpm test:e2e`):**
   - Configurar execução contra `next build && next start` (ou `next dev`) com banco seedado.
2. **Cenários Críticos (5 specs):**
   - `auth-rbac.spec.ts`: login, bloqueio de acesso não autenticado, logout e visibilidade da sidebar por papel (`TENANT_ADMIN` vs `COMMERCIAL`).
   - `page-builder-publish.spec.ts`: editar bloco no Page Builder → verificar que o site público **não** mudou antes de publicar → clicar "Publicar alterações" → verificar no site público → restaurar revisão anterior.
   - `catalog-and-media.spec.ts`: upload de imagem + vinculação em produto + exibição em `/equipamentos/[slug]`.
   - `leads-and-lgpd.spec.ts`: envio de orçamento em `/contato` com validação LGPD + verificação no `/admin/leads` + exportação CSV.
   - `seo-redirects.spec.ts`: alteração de slug de página publicada → redirecionamento 301 automático no site público.

**Critérios de aceite:**
- `pnpm test:e2e` executa todos os 5 cenários com 100% de sucesso em CI/local.

---

## Checklist de Go-Live (Ações de Negócio & Infra — Fora de Código)

Estes itens não exigem desenvolvimento adicional, apenas preenchimento/configuração antes da publicação oficial da Moinho Máquinas:

- [ ] Preencher dados oficiais em `/admin/settings` (Marca, Logotipo final, Telefone, WhatsApp `5549...`, E-mail público, Endereço, Redes Sociais, `leadNotificationEmail`).
- [ ] Configurar variáveis de produção no `.env`: `DATABASE_URL`, `AUTH_JWT_SECRET`, `APP_ENCRYPTION_KEY`, `SMTP_*`, `CRON_SECRET` e (se S3/R2) `MEDIA_STORAGE_DRIVER=s3` + credenciais S3.
- [ ] Ativar o agendador externo (a cada 1–5 min) apontando para `POST /api/internal/cron/publish-scheduled` com header `Authorization: Bearer <CRON_SECRET>`.
- [ ] Configurar GA4 (`G-...`) / GTM (`GTM-...`) e verificação do Google Search Console em `/admin/seo`.
- [ ] Configurar provedor/chave de IA em `/admin/ai` (opcional, se for usar OpenAI/Gemini além do `editorial_assist`).
- [ ] Substituir textos, fotos e PDFs de demonstração pelo catálogo oficial da Moinho Máquinas.


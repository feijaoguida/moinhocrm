# Feature Specification: Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer (Phase 16)

**Feature Branch**: `006-platform-themes-plans-logs-and-site-importer`  
**Created**: 2026-12-07  
**Status**: Implemented  
**Reference**: `.specify/memory/constitution.md`, `harness/docs/decisions.md` (ADR-021..ADR-026), `docs/plano-acao-fase-16-temas-planos-logs-importador.md`, `docs/importador-sites-especificacao.md`, `docs/prompt-ia-geracao-sites-moinhocms.md`

---

## Contexto e Diagnóstico Atual

Após a conclusão das Fases 14 e 15 (isolamento estrito `/<slug>/admin`, portal independente `/backoffice` para Super Admin, raiz `/` dedicada à Landing Page SaaS e suporte inicial a um segundo tema `aqua-clean` para o tenant `jcbebedouros`), quatro lacunas estruturais limitam a operação e a escala comercial da plataforma:

1. **Temas rígidos em código e ausência de tema global da plataforma:** hoje `SiteSetting.themeKey` seleciona apenas presets fixos em código (`industrial-default` e `aqua-clean`). Para que cada site tenha sua própria identidade (paleta, fontes, bordas, logos e favicon) sem deploy, é necessário suportar tokens customizáveis por tenant e uma configuração global de tema para o `/backoffice` e a Landing Page SaaS (`/`).
2. **Landing Page do SaaS hardcoded em código:** atualmente `/` é renderizada por `SaasLandingPage` (`src/components/saas/*`) lendo constantes estáticas em `src/modules/saas/landing-content.ts`. Qualquer alteração de textos, destaques, vitrine ou FAQ exige alteração de código e novo deploy.
3. **Planos hardcoded em `SAAS_PLANS`:** os planos exibidos na Landing Page SaaS e selecionáveis em `/backoffice/tenants` (`starter`, `professional`, `enterprise`) estão fixos em código (`src/modules/saas/landing-content.ts`) sem CRUD no Backoffice.
4. **Ausência de controle centralizado de Logs de Erros e de Importador de Sites no Super Admin:** erros de API/servidor só vão para `console.error` (sem histórico, triagem ou reciclagem no `/backoffice`), e o onboarding de um novo site (como o da JC Bebedouros a partir de um `.zip`) ainda exige escrita de seed e cópia manual de imagens em `public/`.

Esta especificação define a arquitetura, os modelos de dados, as APIs, as telas do `/backoffice` e a documentação oficial para resolver os quatro pontos com segurança e rastreabilidade.

---

## Functional Requirements

- **FR-01 — Tema Próprio por Tenant e Tema Global da Plataforma (`/backoffice/settings`):**
  - Evoluir `SiteSetting` com `themeTokens Json?` e `faviconMediaId String?` (retrocompatível com `themeKey`), validados por `themeTokensSchema` (Zod): cores hex `#RRGGBB` estritas (`primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer`, `action`, `onAction`, `accent`, `surface`, `onSurface`, `surfaceAlt`, `outline`, `outlineSubtle`, `textSecondary`, `textMuted`, `whatsapp`), preset de tipografia por allowlist (`industrial-condensed`, `clean-modern`, `editorial-serif`, `tech-mono`) e raio de borda (`sharp`, `rounded`, `pill`).
  - Criar tabela singleton `PlatformSetting` (id `"default"`) armazenando `brandName`, `tagline`, `themeKey`, `themeTokens`, `logoUrl`, `darkLogoUrl`, `faviconUrl`, `landingContentJson`, e políticas de retenção de logs.
  - Aplicar o tema configurado em `PlatformSetting` tanto no shell `/backoffice/**` quanto na Landing Page SaaS (`/`), gerando variáveis CSS customizadas (`--color-*`, `--font-*`) de forma segura no servidor (nunca CSS arbitrário vindo do banco).
  - Permitir que o Super Admin gerencie o tema global em `/backoffice/settings` e personalize `themeKey`/`themeTokens` de cada tenant em `/backoffice/tenants/[id]` (e opcionalmente pelo tenant em `/<slug>/admin/settings`).

- **FR-02 — Landing Page do SaaS Gerenciável pelo Super Admin (`/backoffice/landing`):**
  - Permitir editar, pré-visualizar e publicar os textos e blocos estruturados da Landing Page SaaS (`/`): badge/eyebrow, headline, subheadline e pilares do Hero; recursos/features; links da vitrine ao vivo; etapas "Como funciona"; seção de demonstração comercial; perguntas do FAQ; rodapé e SEO da raiz (`seoTitle`, `seoDescription`).
  - Persistir em `PlatformSetting.landingContentJson` validado por `landingContentSchema` (Zod), mantendo fallback automático para os defaults de `src/modules/saas/landing-content.ts` e botão **"Restaurar padrão de fábrica"** com confirmação.
  - Consumir automaticamente da base de dados o tema global (`PlatformSetting`) e os planos ativos (`PlatformPlan`), mantendo os blocos estruturados (sem HTML/JS arbitrário).

- **FR-03 — CRUD Completo de Planos no Backoffice (`/backoffice/plans`):**
  - Criar modelo `PlatformPlan` (`id`, `key` único, `name`, `badge`, `subtitle`, `priceLabel`, `billingCycle`, `ctaLabel`, `features` JSON, `limits` JSON, `isFeatured`, `isActive`, `position`).
  - Disponibilizar CRUD completo para o Super Admin em `/backoffice/plans` via `GET/POST /api/backoffice/plans` e `PATCH/DELETE /api/backoffice/plans/[id]` com registro em `AuditLog`.
  - Bloquear exclusão (`409 PLAN_IN_USE`) quando houver `Tenant` com `planKey` vinculado, orientando desativar (`isActive = false`) ou migrar os tenants antes.
  - Alimentar dinamicamente a seção `#planos` e o `<select>` do formulário de demonstração na Landing Page SaaS (somente `isActive = true`, ordenados por `position`) e os seletores de plano no `/backoffice/tenants` e `/backoffice/tenants/[id]`.

- **FR-04 — Controle de Logs de Erros do Sistema com Reciclagem (`/backoffice/logs`):**
  - Criar `enum ErrorLogLevel { WARN, ERROR, FATAL }` e modelo `SystemErrorLog` com deduplicação por `fingerprint` (incrementando `occurrences` e atualizando `lastSeenAt` dentro da janela ativa ou quando não resolvido), registrando `level`, `source`, `code`, `message`, `stack` (truncado), `path`, `method`, `statusCode`, `tenantId`, `userId`, `requestId`, `metadata` sanitizado e status de resolução (`resolvedAt`, `resolvedByUserId`).
  - Criar logger centralizado `recordSystemError()` com redação obrigatória de segredos (`password`, `token`, `secret`, `authorization`, `cookie`, `apiKey`, `encryptedApiKey`) integrada ao `handleRouteError()` e aos fluxos críticos (`proxy.ts`, `auth`, `smtp`, `importer`, `ai`, `error.tsx` via endpoint autenticado/restrito ou captura server-side).
  - Construir interface `/backoffice/logs` com:
    - Resumo de indicadores (abertos, críticos nas últimas 24h, resolvidos, política de retenção ativa).
    - Filtros por `level`, `source`, status (`abertos`/`resolvidos`/`todos`), `tenantId`, janela de datas e busca textual; visualização de detalhes (stack e metadata sanitizado) e botão **"Marcar como resolvido"** / **"Reabrir"**.
    - **Reciclagem Manual:** limpar logs resolvidos, remover logs mais antigos que `N` dias (`7`, `15`, `30`, `60`, `90`) ou expurgar com confirmação e `AuditLog` (`backoffice.error_logs.recycle`).
    - **Reciclagem Automática:** configuração de política em `/backoffice/logs` (ou `/backoffice/settings`) com `errorLogRetentionDays`, `errorLogAutoRecycleEnabled` e `errorLogMaxRows`, executável via `POST /api/internal/cron/recycle-error-logs` protegido por `CRON_SECRET` (`timingSafeEqual`) e botão **"Executar reciclagem agora"**.

- **FR-05 — Importador de Sites Controlado no Super Admin (`/backoffice/importer`):**
  - Restrito exclusivamente ao Super Admin (`requirePlatformAdmin()`, `SessionScope.PLATFORM`).
  - **Cenário 1 — Pacote Estruturado (`site.json` + `assets/`):**
    - Upload de arquivo `.zip` (limite configurável, ex.: 50 MB) com proteção anti _zip-slip_ (`..`, caminhos absolutos, symlinks), filtro de extensões permitidas (`site.json`, imagens JPG/PNG/WebP/SVG se sanitizado ou bloqueado conforme regra vigente — manter SVG apenas como logo estático ou converter/validar estritamente; imagens de conteúdo JPG/PNG/WebP validadas por magic bytes).
    - Validação integral de `site.json` contra `sitePackageManifestSchema` (Zod), verificando versão de schema, slug do tenant (ou seleção de tenant existente), `themeKey`/`themeTokens`, `siteSettings`, `menus`, `categories`, `products`, `pages` (com `validateSectionInput()` para todos os 17 blocos) e `redirects`.
    - Upload automático dos arquivos de `assets/` para o storage do tenant como `MediaAsset` (`PUBLIC`) e reescrita automática de todas as referências relativas (`assets/...`) para `/api/media/<mediaAssetId>`.
    - Etapa obrigatória de **Dry-Run / Prévia**: exibe resumo estruturado (tenant alvo, páginas, seções, produtos, categorias, menus, mídias que serão criadas e eventuais avisos/erros) antes de gravar no banco.
    - Efetivação idempotente com registro em `AuditLog` (`backoffice.importer.execute`).
  - **Cenário 2 — Pacote HTML/Tailwind/JS (Protótipos Estáticos):**
    - Extração segura dos arquivos em memória/buffer **sem executar HTML, CSS ou JavaScript**.
    - Conversor assistido (parser estrutural HTML + leitura de `js/tailwind-config.js` / `css/styles.css` + suporte opcional ao provedor de IA configurado na plataforma) que produz:
      1. Rascunho editável de `site.json` mapeado para `themeTokens` + `SECTION_CATALOG`.
      2. Relatório de compatibilidade (seções reconhecidas com alta confiança, blocos convertidos como `rich_text` ou pendentes, e textos/scripts ignorados).
    - **Revisão humana obrigatória** na UI (editor JSON validado + relatório) antes de submeter ao mesmo pipeline de Dry-Run e Efetivação do Cenário 1.

- **FR-06 — Documentação Integrada e Guia para IA Geradora de Sites:**
  - Manter `docs/importador-sites-especificacao.md` e `docs/prompt-ia-geracao-sites-moinhocms.md` como referência canônica no repositório.
  - Exibir na própria página `/backoffice/importer` a aba **"Guia do ZIP & Prompt para IA"** com resumo visual das árvores de pastas dos 2 cenários, tabela dos 17 blocos do Page Builder, botão para baixar `site-template.json` de exemplo e botão para copiar o bloco de prompt da IA.

---

## Non-Functional Requirements & Guardrails

- **Segurança do Importador:** nunca executar `<script>` ou `eval` sobre arquivos do `.zip`, bloquear _zip-slip_ e _zip-bomb_ (limites de tamanho comprimido, descomprimido e quantidade de entradas), validar magic bytes das mídias e sanitizar HTML via `sanitizeRichHtml`.
- **Segurança de Temas:** gerar variáveis CSS apenas a partir de cores hex validadas (`/^#[0-9A-Fa-f]{6}$/`) e enums de fontes/raios; nunca aceitar strings CSS arbitrárias vindas do banco.
- **Privacidade nos Logs:** `SystemErrorLog` deve redigir chaves sensíveis antes da persistência e nunca armazenar corpos brutos de formulários de senha, tokens JWT ou cookies.
- **Compatibilidade Next.js 16.5 (`cacheComponents: true`):** rotas Server Component que leem `headers()`, `cookies()`, `params` ou `searchParams` continuam envolvidas em `<Suspense>` explícito, sem `export const dynamic = "force-dynamic"`.
- **Isolamento Multi-Tenant:** nenhum endpoint de `/api/admin/**` pode acessar `PlatformSetting`, `PlatformPlan`, `SystemErrorLog` ou o importador de sites; tudo permanece exclusivo do `/backoffice/**` (`requirePlatformAdmin`).

---

## Fora de Escopo (Fases Futuras)

- Gateway de pagamento online (Stripe/Asaas/Pagar.me), cobrança recorrente automática e bloqueio automático por limite de plano.
- Upload e compilação de componentes React/JSX arbitrários por tenant.

# Decisões de Arquitetura (ADRs)

## ADR-001 — Gerenciador de pacotes (`pnpm`)
- **Contexto:** O ambiente possui `npm` `11.9.0`, `pnpm` `12.5.1` e `yarn` `1.22.22`.
- **Decisão:** Adotar `pnpm` (`packageManager: "pnpm@12.5.1"`) como gerenciador de pacotes padrão do projeto.
- **Alternativas:** `npm` ou `yarn`.
- **Consequências:** Lockfile `pnpm-lock.yaml` versionado; todos os scripts e instruções do harness utilizam `pnpm`.

## ADR-002 — Base Next.js App Router e TypeScript `strict`
- **Contexto:** A especificação em `docs/AGENTS.md` e `docs/architecture.md` exige Next.js App Router com TypeScript em modo `strict`, preferência por Server Components e Tailwind CSS.
- **Decisão:** Inicializar a aplicação com `create-next-app@16.5.0` (`next@16.5.0`, `react@19.3.1`, `react-dom@19.3.1`, `typescript@5.9.3`, `tailwindcss@4.3.3`, `@tailwindcss/turbopack@4.3.3`, `eslint@10.16.0`, `eslint-config-next@16.5.0`, `babel-plugin-react-compiler@1.0.0`), diretório `src/`, alias `@/*`, `strict: true` e script `typecheck` (`tsc --noEmit`).
- **Alternativas:** Configuração manual do zero ou fixar versão anterior do Next.js.
- **Consequências:** Mantém suporte atualizado para React 19, Turbopack e `cacheComponents: true` (que exigirá atenção explícita a isolamento por tenant/cookie nas fases seguintes).

## ADR-003 — Reconciliação da estrutura do harness e documentação
- **Contexto:** Na inspeção inicial (`00-01`), o repositório continha apenas `docs/`, sem `README.md`, `MEMORY.md` ou diretório `harness/` (`decisions.md` e arquivos de tarefas).
- **Decisão:** Preservar os documentos existentes em `docs/` (incluindo `docs/PROGRESS.md` e `docs/AGENTS.md`), criar `README.md` na raiz, `docs/MEMORY.md`, `harness/docs/decisions.md` e os arquivos de tarefa em `harness/tasks/phase-XX-.../`. Manter o `AGENTS.md` gerado pelo Next.js na raiz como referência do framework, preservando `docs/AGENTS.md` como fonte principal de regras do projeto.
- **Alternativas:** Mover toda a pasta `docs/` ou duplicar arquivos.
- **Consequências:** Mantém rastreabilidade alinhada ao harness sem quebrar referências existentes.

## ADR-004 — Tooling de qualidade (`Prettier` + `Vitest`)
- **Contexto:** A tarefa `00-02` exige padronização de formatação e suite de testes automatizados compatível com TypeScript e alias `@/*` do App Router.
- **Decisão:** Adotar `prettier@3.10.2` (`.prettierrc` e `.prettierignore`) e `vitest@5.1.2` (`vitest.config.ts` com `environment: "node"` e alias `@` -> `./src`), além do script unificado `pnpm check` (`lint`, `typecheck`, `format:check`, `test`).
- **Alternativas:** Jest + ESLint formatting rules.
- **Consequências:** Execução rápida de testes unitários e de integração em Node sem configuração complexa de transpilação; suites React/DOM futuras poderão usar diretivas/ambientes específicos quando necessário.

## ADR-005 — Estrutura modular, validação de ambiente com Zod e headers base
- **Contexto:** A tarefa `00-03` estabelece a organização modular de `docs/architecture.md`, validação de ambiente e base de segurança HTTP antes da Fase 01.
- **Decisão:** Organizar rotas públicas em `src/app/(public)/`, reservar `src/components/`, `src/modules/` e `src/server/{dal,policies,services}`, validar variáveis server-side com `zod@4.6.7` em `src/lib/env/index.ts`, padronizar respostas JSON em `src/lib/http/responses.ts`, aplicar `BASE_SECURITY_HEADERS` via `next.config.ts` e expor `GET /api/health` com `Cache-Control: no-store`.
- **Alternativas:** Ler `process.env` diretamente nos módulos ou configurar middleware antes de existir autenticação/tenancy.
- **Consequências:** Falhas de configuração são detectadas de forma tipada na fronteira server-side; quando rotas forem movidas no App Router, `next typegen` deve atualizar `.next/types` antes de `tsc --noEmit`.

## ADR-006 — PostgreSQL 16 (porta 5438) e Prisma 6
- **Contexto:** O host possui outros containers ocupando as portas `5432`–`5437`. A arquitetura define PostgreSQL + Prisma como persistência principal.
- **Decisão:** Provisionar `postgres:16-alpine` via `docker-compose.yml` mapeado na porta `5438:5432` e utilizar `prisma@^6` + `@prisma/client@^6` (`6.19.3`) com `pnpm` (`allowBuilds` configurado em `pnpm-workspace.yaml` para Prisma e `esbuild`).
- **Alternativas:** Prisma 7 (maior superfície de mudanças recentes) ou alterar portas de serviços externos no host.
- **Consequências:** Banco isolado para desenvolvimento e testes de integração locais; migrations ficam versionadas em `prisma/migrations/`.

## ADR-007 — Hash de senha Argon2id nativo do Node 24
- **Contexto:** `docs/security.md` exige Argon2id com parâmetros recomendados para senhas. O ambiente utiliza Node.js `v24.14.0`, que possui suporte nativo a `crypto.argon2Sync("argon2id", ...)`.
- **Decisão:** Utilizar `node:crypto` nativo (`argon2Sync` com `memory=19456`, `passes=2`, `parallelism=1`, `tagLength=32`, nonce aleatório de 16 bytes e `timingSafeEqual`) em `src/lib/security/password.ts`, atualizando `@types/node` para `^24`.
- **Alternativas:** Instalar bindings nativos externos (`argon2` / `@node-rs/argon2`).
- **Consequências:** Zero dependência nativa externa para compilar no container/CI mantendo conformidade com OWASP Argon2id.

## ADR-008 — JWT curto (`jose`) + Sessões persistidas com Refresh Token rotativo
- **Contexto:** `docs/security.md` exige JWT assinado curto com `iss`/`aud`/`sub`/`sid`/`iat`/`exp`, cookies `HttpOnly`, sessões revogáveis e rotação com detecção de reuso.
- **Decisão:** Emitir JWT HS256 de 15 minutos via `jose@6.2.19` vinculado a `Session` no PostgreSQL e refresh token randômico de 7 dias armazenado apenas como hash SHA-256; detectar reuso de refresh token revogado invalidando todas as sessões ativas do usuário e registrando evento de auditoria.
- **Alternativas:** Sessão stateless apenas em JWT (impossibilita revogação imediata) ou session ID opaco sem JWT.
- **Consequências:** Revogação imediata em logout/comprometimento e compatibilidade com cookies `HttpOnly` no App Router.

## ADR-009 — Páginas autenticadas com `<Suspense>` sob `cacheComponents: true`
- **Contexto:** Next.js `16.5.0` está configurado com `cacheComponents: true`, no qual leituras dinâmicas de `cookies()`/`headers()` exigem boundary `<Suspense>` (em vez de `dynamic = "force-dynamic"`).
- **Decisão:** Envolver componentes server-side que leem `cookies()`/`headers()` (como `/admin` e `/admin/login`) em `<Suspense>` explícito.
- **Alternativas:** Desativar `cacheComponents` no `next.config.ts`.
- **Consequências:** Mantém o modelo padrão do Next.js 16.5 ativo e garante renderização dinâmica segura por requisição para rotas autenticadas e multi-tenant.

## ADR-010 — Storage adapter desacoplado e validação por magic bytes (SVG bloqueado)
- **Contexto:** `docs/AGENTS.md` e `docs/security.md` proíbem armazenar binários no PostgreSQL e exigem validação real de MIME, nomes aleatórios e bloqueio/sanitização de SVG.
- **Decisão:** Definir interface `StorageAdapter` em `src/lib/storage/types.ts` com implementação inicial `LocalDiskStorageAdapter` gravando em `.storage/` com checagem de path traversal; validar uploads por assinatura binária (JPEG, PNG, WebP, PDF) e bloquear SVG na v1.
- **Alternativas:** Integrar S3/R2 ou `sharp` já na primeira versão.
- **Consequências:** Atende os requisitos sem serviços externos prematuros; futura migração para object storage exige apenas novo adapter implementando `StorageAdapter`.

## ADR-011 — Sanitização HTML por allowlist no servidor
- **Contexto:** Campos editoriais de texto rico (como corpo de artigos) exigem proteção contra XSS sem depender de DOM pesado ou sanitização apenas no cliente.
- **Decisão:** Implementar `sanitizeRichHtml` e `isSafeHref` em `src/lib/security/sanitize.ts` aplicando allowlist estrita de tags semânticas, removendo scripts/iframes/eventos e validando esquemas de URL antes de persistir no banco.
- **Alternativas:** Armazenar HTML bruto ou instalar biblioteca com `jsdom` no servidor.
- **Consequências:** Conteúdo persistido em `bodySanitized` já é seguro e determinístico para renderização SSR.

## ADR-012 — Catálogo controlado do Page Builder e preview com token temporário
- **Contexto:** O construtor de páginas não pode armazenar nem executar JSX, CSS ou scripts vindos do banco (`docs/AGENTS.md` e `docs/architecture.md`), e previews não podem vazar rascunhos nem ser indexados.
- **Decisão:** Registrar 14 tipos de seção em `src/modules/page-builder/catalog.ts` com schemas Zod versionados, variantes permitidas e placeholders neutros; separar metadados client-safe em `src/modules/page-builder/metadata.ts`; e proteger `/preview/[pageId]` com `robots: noindex, nofollow` e JWT HS256 curto (`10m`) validando `tenantId` e `pageId`.
- **Alternativas:** Persistir templates HTML livres ou usar flag booleana na URL de preview.
- **Consequências:** Garantia estrita de contratos na gravação e na renderização SSR, sem exposição de rascunhos a crawlers ou visitantes não autorizados. Under Next.js 16.5 `cacheComponents: true`, `params` e `searchParams` de rotas dinâmicas devem ser aguardados dentro do boundary `<Suspense>`.

## ADR-013 — Catálogo industrial sem preço/checkout, bloqueio de exclusão de categoria em uso e leads por Host
- **Contexto:** A especificação define catálogo B2B industrial sem e-commerce/checkout na v1 (`docs/SPEC.md`), integridade de categorias em uso (`docs/database.md`) e captação pública segura de orçamentos (`docs/security.md`).
- **Decisão:** Modelar `Product` com ficha técnica estruturada (`specifications` JSON validado) e solicitação de orçamento via `Lead`; bloquear `deleteCategory` com HTTP 409 quando houver produtos ou subcategorias vinculados; e resolver o tenant de `POST /api/public/leads` exclusivamente pelo `Host` com CSRF e rate limit.
- **Alternativas:** Permitir exclusão em cascata de categorias ou aceitar `tenantId` no payload do formulário público.
- **Consequências:** Previne perda acidental de classificação do catálogo e elimina risco de spoofing/IDOR no envio de leads públicos.

## ADR-014 — Sitemap/robots dinâmicos por tenant com controle independente de OAI-SearchBot e GPTBot
- **Contexto:** `docs/seo-and-ai-discovery.md` exige `sitemap.xml` e `robots.txt` dinâmicos por tenant/domínio, separação entre busca (`OAI-SearchBot`) e treinamento (`GPTBot`), e JSON-LD estritamente factual.
- **Decisão:** Implementar Route Handlers dinâmicos em `src/app/robots.txt/route.ts` e `src/app/sitemap.xml/route.ts` resolvendo o tenant pelo `Host`; gerar JSON-LD via builders tipados sem `offers`/`aggregateRating` fictícios e escapando `<` com `\u003c`; gerenciar 301/308 em `Redirect` sem loops.
- **Alternativas:** Arquivos estáticos `robots.txt` / `sitemap.xml` em `public/`.
- **Consequências:** Suporta múltiplos domínios e tenants mantendo isolamento completo de URLs e políticas de rastreamento.

## ADR-015 — Copiloto de IA agnóstico, chaves AES-256-GCM e revisão humana obrigatória
- **Contexto:** `docs/ai-assistant.md` e `docs/security.md` exigem provedor desacoplado, chaves criptografadas no banco, cotas por tenant, guardrails contra invenção de dados técnicos e proibição de publicação automática pela IA.
- **Decisão:** Armazenar chaves por tenant criptografadas com AES-256-GCM (`src/lib/security/crypto.ts`), implementar interface `AIProviderAdapter` com adapters `editorial_assist` (rascunho local baseado em fatos confirmados) e `openai_compatible` (HTTP com timeout e Zod), verificar cota mensal antes da chamada externa e persistir toda geração como `PENDING_REVIEW`.
- **Alternativas:** Acoplar o CMS diretamente ao SDK de um fornecedor ou usar chave global única sem cota por tenant.
- **Consequências:** Permite operação segura sem dependência obrigatória de chave externa paga em desenvolvimento e garante revisão humana explícita.

## ADR-016 — Editor Rich Text Tiptap alinhado à allowlist server-side (`09-02`)
- **Contexto:** Campos editoriais (`Article`, descrição técnica de `Product`, `ProjectCase` e bloco `rich_text`) exigem HTML cru em `<textarea>`, prejudicando a usabilidade de editores não técnicos.
- **Decisão:** Adotar `@tiptap/react` (`@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-underline`) com `immediatelyRender: false` (compatibilidade SSR no React 19 / Next.js 16.5) e toolbar restrita às tags já aceitas por `sanitizeRichHtml` (`src/lib/security/sanitize.ts`).
- **Alternativas:** Manter `<textarea>` HTML cru ou instalar editor com saída em Markdown/JSON proprietário exigindo reescrita do renderizador.
- **Consequências:** Experiência WYSIWYG simples e segura mantendo a sanitização HTML no servidor como barreira única contra XSS.

## ADR-017 — Notificação de leads via SMTP agnóstico (`nodemailer`) com degradação graciosa (`09-06`)
- **Contexto:** Leads gravados no banco sem aviso imediato atrasam o atendimento comercial, enquanto acoplar a aplicação a um SDK proprietário restringe hospedagens.
- **Decisão:** Integrar `nodemailer` via variáveis opcionais `SMTP_*` em `src/lib/env/index.ts`, disparando o e-mail após a gravação do `Lead` em bloco isolado para que falhas de SMTP não impeçam o retorno `201` ao visitante.
- **Alternativas:** SDK específico (Resend/Postmark) ou fila Redis/worker separado (proibido nesta arquitetura pelo `docs/AGENTS.md`).
- **Consequências:** Funciona com qualquer servidor SMTP e degrada com segurança em ambiente local sem credenciais configuradas.

## ADR-018 — Separação entre rascunho (`PageSection`) e revisão publicada (`Page.publishedRevisionId`) (`10-01`)
- **Contexto:** Editar blocos de uma página `PUBLISHED` atualmente altera diretamente o site no ar, e `PageRevision.snapshot` não inclui as `PageSection`.
- **Decisão:** Armazenar o snapshot completo (`{ meta, sections }`) em `PageRevision`, adicionar `publishedRevisionId` e `hasUnpublishedChanges` em `Page`, servir páginas públicas a partir da revisão publicada (com fallback para `PageSection` quando `publishedRevisionId` for nulo) e manter `/preview/[pageId]` lendo o rascunho.
- **Alternativas:** Duplicar linhas inteiras de `Page` como rascunho paralelo (aumentaria conflitos de `slug` e relacionamentos).
- **Consequências:** Publicação segura e restauração fiel de seções sem migração destrutiva para páginas já existentes.

## ADR-019 — Adoção do Spec Kit integrado ao Harness para Fases 09 e 10
- **Contexto:** A avaliação contra `ESPECIFICACAO_FUNCIONAL_CMS.md` gerou 13 entregas estruturadas em duas ondas (Usabilidade e Governança).
- **Decisão:** Instanciar a estrutura Spec Kit em `.specify/memory/constitution.md` e `specs/001-cms-usability-governance/` (`spec.md`, `plan.md`, `data-model.md`, `contracts/admin-api.md`, `tasks.md`) espelhada 1:1 com as tarefas `09-01`..`09-06` e `10-01`..`10-07` em `harness/tasks/`.
- **Alternativas:** Manter apenas notas avulsas em `docs/`.
- **Consequências:** Rastreabilidade completa entre requisitos funcionais, contratos de API, migrations e checklist executável do harness.

## ADR-020 — Resolução Multi-Tenant Híbrida (Path, Subdomínio e Domínio Próprio) + Vercel Domains API (`13-01`, `13-02`)
- **Contexto:** O sistema será hospedado na Vercel em dois ambientes (Homologação e Produção), iniciando com o domínio padrão `moinhocrm.vercel.app` (que não suporta wildcard `*.vercel.app`) e evoluindo futuramente para um domínio próprio do SaaS (`sistemasaas.com.br` + `*.sistemasaas.com.br`) e domínios customizados dos clientes comprados no Registro.br (`empresa1.com.br`).
- **Decisão:** Adotar resolução pública híbrida 100% server-side com prioridade determinística (1. `Domain` customizado verificado → 2. subdomínio `*.APP_ROOT_DOMAIN` / `*.localhost` → 3. path `/<slug>` no domínio raiz via `src/proxy.ts` com lista de slugs reservados e descarte obrigatório de headers `x-tenant-*` externos) e propagar `basePath` nas rotas públicas. Para domínios customizados, integrar a Vercel Domains REST API via adapter `src/lib/vercel/domains.ts` (`live` em Produção, `mock` em Local/Homologação) com ciclo `PENDING → verificação DNS (Registro.br) → ACTIVE`.
- **Alternativas:** Exigir compra imediata de domínio raiz antes de validar Homologação/Produção, ou manter cadastro manual de domínios no painel da Vercel.
- **Consequências:** Permite simular os 3 modos localmente e operar múltiplos tenants desde o dia 1 em `moinhocrm.vercel.app/<slug>`, migrando sem retrabalho para subdomínios e domínios próprios automatizados.

## ADR-021 — Portal `/backoffice` de Gestão SaaS para Super Admin (`13-03`)
- **Contexto:** Como plataforma SaaS multi-tenant, o dono da plataforma (`isPlatformAdmin`) precisa de uma área dedicada separada do `/admin` editorial de cada tenant para provisionar novas empresas, criar o usuário administrador inicial do cliente, gerenciar domínios/status e preparar a base para futuros planos/cobrança.
- **Decisão:** Criar o route group dedicado `/backoffice` (`src/app/(backoffice)/backoffice/**`) e APIs `/api/backoffice/**` estritamente protegidos por `requirePlatformAdmin()`, evoluir o bootstrap de tenants para provisionar o `TENANT_ADMIN` inicial e página inicial starter sem exigir domínio próprio obrigatório, e adicionar campos preparatórios (`Tenant.planKey`, `Tenant.allowCustomDomains`) sem implementar cobrança ou checkout nesta fase.
- **Alternativas:** Expandir `/admin/tenants` dentro do shell editorial do tenant.
- **Consequências:** Separação clara entre operação da plataforma SaaS (`/backoffice`) e gestão editorial de cada cliente (`/admin`), com evolução limpa para planos e billing no futuro.

## ADR-022 — Separação da Raiz SaaS (Página de Venda + `PlatformLead`) e Migração In-Place `moinho` → `moinhomaquinas` (`14-01`–`14-04`)
- **Contexto:** Após a Fase 13, o site institucional da Moinho Máquinas ainda ocupava a raiz da plataforma (`localhost:3000/` e `moinhocrm.vercel.app/`) via vínculo de `Domain` sob o slug `"moinho"`. Com a evolução para SaaS multi-tenant, a raiz da plataforma precisa servir a página de venda do próprio SaaS, enquanto a Moinho Máquinas opera como um tenant isolado em `/moinhomaquinas`, `moinhomaquinas.<APP_ROOT_DOMAIN>` e futuro domínio próprio (`moinhomaquinas.com.br`).
- **Decisão:** (1) Reservar determinísticamente a raiz de hosts da plataforma (`isRootPlatformHost` sem `pathSlug`) para a página de venda do SaaS, impedindo em `resolveTenantByHost` e `createTenantDomain` que qualquer tenant ocupe o host raiz; (2) Migrar o tenant existente `slug: "moinho"` para `"moinhomaquinas"` in-place via script idempotente (`pnpm db:migrate-moinhomaquinas`), preservando 100% dos registros relacionados e adicionando redirect `308` de `/moinho/**` → `/moinhomaquinas/**`; (3) Isolar leads comerciais captados na página de venda do SaaS em tabela dedicada `PlatformLead` gerenciada no `/backoffice/leads`, sem misturá-los à tabela multi-tenant `Lead`.
- **Alternativas:** Criar um segundo tenant duplicado `"moinhomaquinas"` (perderia dados editados em produção) ou reutilizar a tabela `Lead` com `tenantId` nulo (enfraqueceria o isolamento multi-tenant do Princípio I).
- **Consequências:** Zero perda de conteúdo na migração de ambientes já publicados, isolamento total entre leads comerciais do SaaS e leads dos clientes, e SEO independente entre a raiz SaaS e os sites dos tenants.

## ADR-023 — Super Admin Desacoplado (`SessionScope`), Admin Restrito ao Domínio do Tenant e Governança Completa no `/backoffice` (`15-01`–`15-04`)
- **Contexto:** A auditoria pós-Fase 14 identificou que o Super Admin (`isPlatformAdmin`) ainda precisava de `Membership` em um tenant para autenticar, o `/admin` rodava na raiz da plataforma sem validar o tenant da URL/domínio (permitindo acesso cruzado e exibindo `/admin/tenants`, `switch-tenant` e botão Backoffice), e o `/backoffice` não possuía edição de `slug`, exclusão segura de tenants nem CRUD completo de usuários do cliente.
- **Decisão:** (1) Introduzir `enum SessionScope` (`PLATFORM`, `TENANT`, `PLATFORM_IMPERSONATION`) em `Session`, permitindo que o Super Admin opere no `/backoffice` via `/api/backoffice/auth/login` sem nenhuma `Membership` em clientes; (2) Restringir `/admin/**`, `/api/admin/**` e `/api/auth/**` exclusivamente ao contexto do tenant resolvido por domínio/subdomínio ou `/<slug>/admin/**` via `src/proxy.ts`, validando no login e em toda requisição que `session.activeTenantId === requestTenant.tenantId`; (3) Remover `/admin/tenants`, `switch-tenant`, logo hardcoded e exposição de contas `isPlatformAdmin` do painel do cliente; (4) Concentrar no `/backoffice/tenants/[id]` o CRUD completo de tenants (edição de `slug` e `DELETE` com `confirmSlug`), CRUD de usuários do tenant e modo suporte temporário `PLATFORM_IMPERSONATION` sem criar `Membership`.
- **Alternativas:** Manter `Membership` fantasma do Super Admin em todo novo tenant ou continuar servindo `/admin` na raiz usando `activeTenantId` apenas do cookie.
- **Consequências:** Separação real entre governança de plataforma (`/backoffice`) e administração isolada de cada empresa (`/<slug>/admin` ou `<domínio>/admin`), impossibilitando acesso cruzado entre tenants ou descoberta de contas da plataforma pelo cliente.

## ADR-024 — Temas Parametrizados por Tokens (`themeTokens`), Tema Global da Plataforma (`PlatformSetting`), Planos (`PlatformPlan`) e Landing Page SaaS Gerenciável (`16-01`, `16-02`)
- **Contexto:** Após a entrada do segundo tema (`aqua-clean` para `jcbebedouros`), cada novo tenant tende a exigir paleta, tipografia, bordas e marca próprias sem exigir novo deploy de código. Além disso, o `/backoffice` e a Landing Page SaaS (`/`) não possuíam tema próprio configurável pelo Super Admin, e os planos e textos da Landing Page SaaS estavam hardcoded em `src/modules/saas/landing-content.ts`.
- **Decisão:** (1) Manter presets estruturais seguros em código (`themeKey`) combinados com `themeTokens` JSON validados estritamente por Zod (cores hex `#RRGGBB` + allowlist de `fontPreset` e `radiusPreset`) convertidos server-side em CSS custom properties; (2) Criar `PlatformSetting` (singleton `"default"`) armazenando tema global da plataforma (aplicado a `/backoffice/**` e `/`) e `landingContentJson` editável em `/backoffice/landing` com fallback para defaults de código; (3) Criar `PlatformPlan` com CRUD completo em `/backoffice/plans` (bloqueando exclusão com `409 PLAN_IN_USE` quando houver tenant vinculado) para alimentar `/` e `/backoffice/tenants`.
- **Alternativas:** Aceitar arquivos CSS livres no banco (risco de quebra visual/CSS injection) ou manter um componente React dedicado por cliente no repositório (não escala sem deploy).
- **Consequências:** Onboarding visual de novos tenants e evolução comercial do SaaS passam a ocorrer integralmente via banco e `/backoffice`, preservando segurança e compatibilidade com `cacheComponents: true`.

## ADR-025 — Observabilidade Centralizada (`SystemErrorLog`) com Redação de Segredos, Deduplicação e Reciclagem (`16-03`)
- **Contexto:** Erros de rotas, proxy, SMTP, IA e futuros fluxos de importação eram registrados apenas em `console.error`, dificultando suporte operacional em produção e sem política de limpeza.
- **Decisão:** Criar `SystemErrorLog` + logger não bloqueante `recordSystemError()` com redação obrigatória de segredos (`password`, `token`, `secret`, `authorization`, `cookie`, `apiKey`), deduplicação por `fingerprint` (`occurrences`, `lastSeenAt`), tela `/backoffice/logs` para triagem/resolução e reciclagem manual ou automática via política (`errorLogRetentionDays`, `errorLogAutoRecycleEnabled`, `errorLogMaxRows`) e endpoint `POST /api/internal/cron/recycle-error-logs` protegido por `CRON_SECRET`.
- **Alternativas:** Adotar apenas logs efêmeros da Vercel ou instalar SDK externo de APM nesta etapa.
- **Consequências:** Histórico de erros persistido, auditável e com crescimento controlado sem adicionar dependências externas obrigatórias.

## ADR-026 — Importador Controlado de Sites no `/backoffice` via `.zip` Estruturado (`site.json` + `assets/`) e Conversor Assistido HTML (`16-04`, `16-05`)
- **Contexto:** Criar um novo tenant a partir de um `.zip` externo exigia extração manual de assets para `public/` e criação de script seed em código. Ao mesmo tempo, importar HTML/JS arbitrário diretamente para o runtime público violaria a segurança e o modelo controlado de seções do `SECTION_CATALOG`.
- **Decisão:** (1) Adotar pacote estruturado `.zip` (`site.json` v1.0 + `assets/`) como contrato oficial do importador determinístico (Cenário 1), usando biblioteca pura JS/TS para `.zip` (ex.: `fflate`), bloqueando *zip-slip*/*zip-bomb*, validando magic bytes para subir imagens como `MediaAsset` e exigindo etapa de **Dry-Run** antes da execução transacional; (2) Para pacotes HTML/Tailwind/JS estáticos (Cenário 2), implementar conversor estático assistido (zero execução de JS/HTML) que gera um rascunho de `site.json` + relatório para **revisão humana obrigatória** antes do Dry-Run e da efetivação; (3) Manter documentação oficial (`docs/importador-sites-especificacao.md`, `docs/prompt-ia-geracao-sites-moinhocms.md`) e guia/template integrados em `/backoffice/importer`.
- **Alternativas:** Renderizar HTML/JS bruto enviado em `.zip` diretamente no domínio do tenant (risco severo de XSS/CSP e quebra de governança do Page Builder).
- **Consequências:** Criação completa de sites de clientes no Super Admin em segundos, sem deploy, mantendo 100% do conteúdo editável no Page Builder e seguro no armazenamento de mídia.

## ADR-027 — Rebrand da Plataforma para RKSpace, Identidade Visual Própria e `/admin` Tematizado por Tenant (`17-01`–`17-06`)
- **Contexto:** A plataforma SaaS anteriormente nomeada `MoinhoCMS` / `moinhocrm` precisava se descolar da marca do cliente piloto (`Moinho Máquinas`) com nome próprio (**RKSpace**), identidade visual tecnológica corporativa (Midnight `#11182E`, Electric Blue `#2563EB`, Indigo `#6657E8`, Cyan `#22C6D8`, Cloud `#F5F7FB`, White `#FFFFFF`, fontes `Sora` + `Inter`), logomarca SVG e favicon próprios, além de garantir que o Backoffice siga a identidade RKSpace enquanto o `/admin` e site público de cada tenant sigam exclusivamente o esquema de cores do próprio tenant.
- **Decisão:** (1) Introduzir o preset `rkspace-saas` e a família tipográfica `rkspace-geometric` (`Sora` + `Inter`) como padrão global de `PlatformSetting`, gerando os SVGs vetoriais e `favicon.ico` em `public/brand/` e `src/app/`; (2) Renomear identificadores de plataforma para `RKSpace` / `rkspace` com compatibilidade retroativa na leitura de JWT e limpeza de cookies antigos, preservando integralmente o tenant `moinhomaquinas`, suas imagens e o redirect `/moinho → /moinhomaquinas`; (3) Injetar dinamicamente as variáveis `--theme-*` do tenant em `AdminLayout` (via `<Suspense>` compatível com `cacheComponents: true`), `AdminShell`, `AdminSidebarNav` e páginas de login/recuperação de senha do tenant.
- **Alternativas:** Hardcodar a nova paleta azul RKSpace no `/admin` de todos os tenants (violaria a identidade própria dos clientes) ou alterar o slug/dados de `moinhomaquinas` (quebraria a vitrine existente).
- **Consequências:** Separação visual completa entre a plataforma RKSpace (`/`, `/backoffice/**`) e cada cliente (`/moinhomaquinas/**`, `/jcbebedouros/**` e futuros tenants).







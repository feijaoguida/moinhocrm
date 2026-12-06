# Constituição do Projeto — MoinhoCMS

**Versão:** 1.0.0  
**Data de ratificação:** 2026-12-05  
**Escopo:** Todo o repositório `moinhocms` (especificações Spec Kit, harness de tarefas e código em `src/` e `prisma/`).

## Princípios Fundamentais

### I. Multi-tenancy Estrito e Isolamento no Servidor

- Toda entidade de negócio (`Page`, `PageSection`, `PageRevision`, `MediaAsset`, `Menu`, `Article`, `ArticleCategory`, `ProductCategory`, `Product`, `Banner`, `Promotion`, `ProjectCase`, `Lead`, `Redirect`, `SiteSetting`, `AIProviderConfig`, `AIGeneration`, `AuditLog`) pertence a um `tenantId` explícito.
- O tenant público é resolvido exclusivamente no servidor pelo cabeçalho `Host` normalizado e verificado (`Domain.status = ACTIVE`, `verifiedAt != null`, `Tenant.status = ACTIVE`).
- O tenant administrativo é obtido exclusivamente da sessão autenticada no servidor (`AuthContext.tenantId`).
- É proibido aceitar ou confiar em `tenantId`, `userId`, `role` ou `permissions` enviados pelo cliente.

### II. Segurança por Padrão e Menor Privilégio

- Todo Route Handler e Server Action administrativo deve validar sessão e autorização explícita (`requirePermission`) no servidor; ocultar controles na UI nunca substitui verificação server-side.
- Mutações administrativas e submissões públicas sensíveis devem validar origem/CSRF (`verifyCsrfOrigin`) e aplicar rate limit quando aplicável.
- Senhas utilizam Argon2id nativo do Node (`crypto.argon2Sync`); JWTs curtos (`15m`, HS256 via `jose`) e refresh tokens rotativos (`7d`, hash SHA-256) trafegam apenas em cookies `HttpOnly`.
- Uploads de mídia validam tamanho, extensão, nome seguro e assinatura binária (magic bytes); SVG permanece bloqueado na v1.
- Todo conteúdo HTML editável (`Article`, `Product.descriptionSanitized`, `ProjectCase.bodySanitized`, bloco `rich_text`) é sanitizado no servidor pela allowlist estrita de `src/lib/security/sanitize.ts` antes de persistir e renderizar.

### III. Page Builder Tipado e Controlado

- O Page Builder opera exclusivamente com blocos registrados em código (`src/modules/page-builder/catalog.ts`), com schemas Zod versionados, variantes permitidas e renderizadores SSR dedicados.
- O banco armazena apenas estrutura tipada e dados JSON validados; é estritamente proibido armazenar ou executar JSX, scripts ou CSS arbitrário vindo do banco.
- Conteúdos em estado `DRAFT`, `SCHEDULED` (futuro) ou `ARCHIVED` nunca podem vazar para rotas públicas ou para o `sitemap.xml`.

### IV. Catálogo Industrial B2B Sob Consulta (Sem E-commerce de Varejo)

- O catálogo destina-se a equipamentos e linhas industriais sob consulta técnica (ficha técnica estruturada, aplicações, diferenciais, galeria e documentos PDF).
- É proibido inventar preços, estoque, promoções com desconto percentual/cronômetro, variações estilo varejo ou fluxos de carrinho/checkout.
- É proibido fabricar especificações técnicas, certificações, clientes, depoimentos ou métricas sem fonte confirmada.

### V. Inteligência Artificial Estritamente Assistiva

- A IA atua apenas como copiloto editorial e de SEO sobre fatos confirmados informados pelo usuário.
- Provedores são agnósticos, chaves de API são criptografadas com AES-256-GCM e nunca reexibidas, cotas mensais por tenant são respeitadas e toda saída nasce como `PENDING_REVIEW`.
- A IA nunca publica alterações automaticamente e nunca gera imagens sintéticas de equipamentos industriais.

### VI. SSR, SEO Técnico e Descoberta Confiável

- Páginas públicas são renderizadas no servidor (SSR) com metadados gerados pelas APIs oficiais do Next.js.
- `sitemap.xml` e `robots.txt` são dinâmicos por tenant/domínio, separando explicitamente `OAI-SearchBot` (busca) de `GPTBot` (treinamento).
- Dados estruturados JSON-LD refletem exclusivamente informações verdadeiras e visíveis na página, sem `offers` ou `aggregateRating` fictícios.

### VII. Disciplina de Stack, Next.js 16.5 e Governança do Harness

- Stack fixa: Next.js `16.5.0` App Router (`cacheComponents: true`), React `19.3.1`, TypeScript `strict: true`, Tailwind CSS v4, PostgreSQL 16 + Prisma `6.19.3`, Vitest `5.1.2`, `pnpm`.
- Sob `cacheComponents: true`, leituras dinâmicas (`cookies()`, `headers()`, `params`, `searchParams`) devem ocorrer dentro de boundaries `<Suspense>` explícitos (nunca usar `export const dynamic = "force-dynamic"`).
- Alterações de banco exigem migrations Prisma versionadas; novas dependências NPM exigem justificativa técnica e aderência à stack.
- Nenhuma tarefa é considerada concluída sem `pnpm check` (`lint`, `typecheck`, `format:check`, `test`), `pnpm build` e atualização de `harness/tasks/**`, `docs/PROGRESS.md`, `docs/MEMORY.md` e `harness/docs/decisions.md` (quando aplicável).

## Governança desta Constituição

- Emendas exigem registro de ADR em `harness/docs/decisions.md` e atualização sincronizada de `docs/AGENTS.md`.
- Toda especificação em `specs/` deve passar pelo _Constitution Check_ em `plan.md` antes do início da execução.

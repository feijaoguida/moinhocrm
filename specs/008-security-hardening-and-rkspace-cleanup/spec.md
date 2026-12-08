# Feature Specification: Hardening Pré-Produção de Segurança & Finalização do Rebrand RKSpace (Phase 18)

**Feature Branch**: `008-security-hardening-and-rkspace-cleanup`  
**Created**: 2026-12-08  
**Status**: Implemented  
**Reference**: `.specify/memory/constitution.md`, `harness/docs/decisions.md`

---

## Contexto e Objetivo

Após a auditoria completa de segurança e confiabilidade pré-produção (20 pontos de verificação), esta fase corrige todas as vulnerabilidades e pontos de alerta identificados antes da publicação em produção, além de concluir a remoção dos últimos identificadores da plataforma `Moinho CMS` em favor da marca **RKSpace** (incluindo migração do e-mail padrão de Super Admin para `admin@rkspace.local`, preservando a senha padrão `MC123456` solicitada pelo projeto e preservando integralmente o tenant cliente `moinhomaquinas`).

---

## Functional & Security Requirements

- **SR-01 — Proteção Anti-Zip Bomb Pré-Descompressão no Importador:**
  - `extractSafeZipEntries()` em `src/modules/importer/zip-security.ts` deve validar limites de entradas (`maxEntries`), caminhos inseguros (zip-slip / extensões bloqueadas), tamanho individual (`maxEntryBytes`) e soma total declarada (`maxTotalUncompressedBytes`) dentro do callback `filter` de `unzipSync` **antes** da alocação dos arquivos descomprimidos em memória, mantendo também as checagens pós-descompressão contra headers ZIP forjados.

- **SR-02 — Hardening de Rate Limiting e Cobertura das Rotas de Autenticação:**
  - `createInMemoryRateLimiter()` em `src/lib/security/rate-limit.ts` deve limitar o crescimento do `Map` (`MAX_TRACKED_KEYS = 10_000`) com limpeza (`prune`) de janelas expiradas e remoção da chave mais antiga em caso de saturação.
  - `getClientIp()` deve priorizar headers de borda confiável (`x-vercel-forwarded-for`, `cf-connecting-ip`, `x-real-ip`) antes de `x-forwarded-for`.
  - Aplicar rate limiting com resposta `429` + header `Retry-After` em `/api/auth/reset-password`, `/api/auth/change-password` e `/api/auth/refresh`.

- **SR-03 — Mitigação de Timing Oracle, Host Poisoning no Reset e Segurança em Seeds:**
  - `loginPlatformAdmin()` e `loginWithPassword()` em `src/modules/auth/service.ts` devem executar `verifyPassword()` contra um hash Argon2id _dummy_ mesmo quando o usuário não existir ou não possuir perfil `isPlatformAdmin`, evitando enumeração por tempo de resposta.
  - `/api/auth/forgot-password` deve construir a origem do link de redefinição via `resolveEffectiveAppUrl(getServerEnv())` + `tenant.basePath`, nunca confiando diretamente no `Host`/`request.url`.
  - `prisma/seed.ts` e `prisma/seeds/jcbebedouros.ts` devem manter o fallback `MC123456` conforme definido, sem sobrescrever `passwordHash` no bloco `update` do `upsert` quando o usuário já existir.

- **SR-04 — Sanitização HTML Baseada em Parser DOM e Restrição de Protocolo em `socialLinks`:**
  - Substituir a sanitização HTML por regex em `src/lib/security/sanitize.ts` pelo parser real `sanitize-html`, preservando a _allowlist_ de tags/atributos/esquemas e garantindo `rel="noopener noreferrer"` em `target="_blank"`.
  - Restringir `socialLinks` no schema Zod de `src/modules/seo/service.ts` para aceitar apenas URLs `http://` ou `https://`.

- **SR-05 — Header HSTS em Produção e Metadados de Segurança no S3:**
  - Incluir `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` em `BASE_SECURITY_HEADERS` (`src/lib/security/headers.ts`) quando `NODE_ENV === "production"`.
  - Estender `StorageAdapter.put(key, data, contentType?)` para propagar `ContentType` e aplicar `ServerSideEncryption: "AES256"` em `S3StorageAdapter.put()`.

- **SR-06 — Limpeza Final da Marca RKSpace e Migração do E-mail Super Admin (`admin@rkspace.local`):**
  - Atualizar `prisma/seed.ts` para usar `admin@rkspace.local` como padrão (migrando automaticamente eventual usuário legado `admin@moinho.local` quando `admin@rkspace.local` ainda não existir), renomear `"Super Admin Moinho"` para `"Super Admin RKSpace"`, atualizar os testes E2E, `preview/[pageId]/page.tsx`, `analytics-scripts.tsx`, `password-service.ts`, `docs/prompt-ia-geracao-sites-rkspace.md`, `leads-service.test.ts`, `README.md`, `docs/PROGRESS.md` e `docs/MEMORY.md`.
  - Preservar integralmente os dados e assets do tenant cliente `moinhomaquinas`, `migrate-moinho-slug.ts` e o nome do volume/banco local `moinhocms`.

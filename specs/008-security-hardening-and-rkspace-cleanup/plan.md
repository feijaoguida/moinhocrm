# Implementation Plan: Phase 18 — Pre-Production Security Hardening & Final RKSpace Platform Cleanup

**Feature:** `008-security-hardening-and-rkspace-cleanup`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/008-security-hardening-and-rkspace-cleanup/spec.md)  
**Tasks:** [tasks.md](file:///home/feijao/projetos/moinhocms/specs/008-security-hardening-and-rkspace-cleanup/tasks.md)

---

## Constitution Check (Princípios I–VII)

- **I. Multi-tenancy Estrito:** Mantido intacto; `moinhomaquinas` e `jcbebedouros` permanecem isolados e com seus dados preservados.
- **II. Segurança por Padrão:** Corrige todos os achados críticos e de alerta da auditoria pré-produção (anti-zip-bomb pré-descompressão, cobertura completa de rate limit com bounded `Map` e IP confiável, mitigação de timing oracle e host poisoning, parser HTML real `sanitize-html`, HSTS e criptografia S3 SSE-AES256).
- **III–VI. Page Builder, Catálogo, IA, SEO:** Mantidos compatíveis; apenas restrição de protocolo `http(s)` em `socialLinks` e renomeação de identificadores de UI/scripts para RKSpace.
- **VII. Stack Next.js 16.5:** Compatível com `cacheComponents: true` e Turbopack; validado com `pnpm check` e `pnpm build`.

---

## Ordem de Execução

1. **Artefatos SpecKit & Harness (`T157`)**
2. **Importador Anti-Zip Bomb (`18-01` / `T158`):** `src/modules/importer/zip-security.ts` + testes em `src/modules/importer/zip-security.test.ts`.
3. **Rate Limit & Endpoints Auth (`18-02` / `T159`):** `src/lib/security/rate-limit.ts`, `rate-limit.test.ts`, `/api/auth/reset-password`, `/api/auth/change-password`, `/api/auth/refresh`.
4. **Auth Timing, Reset Origin & Seeds (`18-03` / `T160`):** `src/modules/auth/service.ts`, `src/app/api/auth/forgot-password/route.ts`, `prisma/seed.ts`, `prisma/seeds/jcbebedouros.ts`.
5. **Sanitização DOM & `socialLinks` (`18-04` / `T161`):** instalar `sanitize-html` + `@types/sanitize-html`, atualizar `src/lib/security/sanitize.ts`, `sanitize.test.ts` e `src/modules/seo/service.ts`.
6. **Headers HSTS & Storage S3 (`18-05` / `T162`):** `src/lib/security/headers.ts`, `headers.test.ts`, `src/lib/storage/{types,local-disk,s3}.ts` e `src/modules/media/service.ts`.
7. **Limpeza RKSpace & `admin@rkspace.local` (`18-06` / `T163`):** `prisma/seed.ts`, `e2e/*.spec.ts`, `src/app/(public)/preview/[pageId]/page.tsx`, `src/components/public/analytics-scripts.tsx`, `src/modules/auth/password-service.ts`, `docs/prompt-ia-geracao-sites-rkspace.md`, `src/app/(backoffice)/backoffice/importer/page.tsx`, `src/components/backoffice/backoffice-site-importer.tsx`, `src/modules/saas/leads-service.test.ts`, `README.md`, `docs/PROGRESS.md`, `docs/MEMORY.md`.
8. **Gate Final (`T164`):** `pnpm check`, `pnpm build` e `pnpm db:seed` (se PostgreSQL local estiver ativo).

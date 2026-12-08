# Tasks: Phase 18 — Security Hardening & RKSpace Platform Cleanup

**Feature:** `008-security-hardening-and-rkspace-cleanup`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/008-security-hardening-and-rkspace-cleanup/spec.md)  
**Plan:** [plan.md](file:///home/feijao/projetos/moinhocms/specs/008-security-hardening-and-rkspace-cleanup/plan.md)

- [x] T157 [18-00] Create SpecKit `specs/008-security-hardening-and-rkspace-cleanup/` and Harness `harness/tasks/phase-18-security-hardening-and-rkspace-cleanup/` task specs
- [x] T158 [18-01] Add pre-decompression `unzipSync` `filter` anti-zip-bomb validation in `src/modules/importer/zip-security.ts` and unit tests in `src/modules/importer/zip-security.test.ts`
- [x] T159 [18-02] Add bounded key eviction/pruning and trusted proxy IP priority in `src/lib/security/rate-limit.ts`, update `rate-limit.test.ts`, and protect `/api/auth/reset-password`, `/api/auth/change-password`, and `/api/auth/refresh`
- [x] T160 [18-03] Mitigate login timing oracle with Argon2id dummy verification in `src/modules/auth/service.ts`, harden reset origin in `src/app/api/auth/forgot-password/route.ts`, and stop overwriting `passwordHash` in seed upserts (`prisma/seed.ts`, `prisma/seeds/jcbebedouros.ts`) while keeping `MC123456` fallback
- [x] T161 [18-04] Install `sanitize-html` + `@types/sanitize-html`, replace regex sanitizer in `src/lib/security/sanitize.ts`, expand `src/lib/security/sanitize.test.ts`, and restrict `socialLinks` to `http(s)://` in `src/modules/seo/service.ts`
- [x] T162 [18-05] Add production `Strict-Transport-Security` header in `src/lib/security/headers.ts` (+ `headers.test.ts`) and propagate `ContentType` + `ServerSideEncryption: "AES256"` in `StorageAdapter` / `S3StorageAdapter` / `src/modules/media/service.ts`
- [x] T163 [18-06] Migrate default Super Admin email to `admin@rkspace.local` (with legacy `admin@moinho.local` DB rename in `prisma/seed.ts`), update E2E specs, remove remaining `Moinho CMS` platform labels (`preview`, `analytics-scripts`, `password-service`, AI prompt guide, `leads-service.test.ts`, `README.md`, `PROGRESS.md`, `MEMORY.md`) while keeping `moinhomaquinas` intact
- [x] T164 [18-06] Run `pnpm check`, `pnpm build`, and `pnpm db:seed` (when local Postgres is active), and mark all SpecKit/Harness artifacts complete

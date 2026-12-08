# Task 18-06 — Limpeza Final RKSpace & Migração de E-mail Super Admin

- **Fase:** Phase 18 — Security Hardening & RKSpace Platform Cleanup
- **Status:** Concluída
- **Spec:** `specs/008-security-hardening-and-rkspace-cleanup/spec.md` (SR-06)
- **Tasks SpecKit:** T163–T164

## Objetivo
Migrar o e-mail padrão do Super Admin para `admin@rkspace.local`, eliminar resquícios de "Moinho CMS" da plataforma e validar o projeto inteiro com `pnpm check` e `pnpm build`.

## Critérios de Aceite
- `prisma/seed.ts` migra `admin@moinho.local` para `admin@rkspace.local` de forma idempotente e usa `"Super Admin RKSpace"`.
- Specs E2E, labels de preview/analytics/e-mail de reset, guia de prompt IA (`docs/prompt-ia-geracao-sites-rkspace.md`), `README.md`, `PROGRESS.md` e `MEMORY.md` atualizados para RKSpace.
- Tenant `moinhomaquinas` e suas imagens/conteúdos preservados intactos.
- `pnpm check` e `pnpm build` 100% verdes.


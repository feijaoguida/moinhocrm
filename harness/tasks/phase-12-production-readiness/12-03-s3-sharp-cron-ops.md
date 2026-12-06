# Task 12-03 — Storage S3/R2, Otimização Sharp e Guia de Operação/Cron

- **Fase:** Phase 12 — Production Readiness (Onda 4)
- **Status:** Pendente
- **Spec:** `specs/002-cms-parity-production/spec.md` (FR-07)

## Entregáveis
- Adapter `src/lib/storage/s3.ts` compatível com AWS S3 / Cloudflare R2 / MinIO via `@aws-sdk/client-s3` + testes unitários.
- Otimização de imagens com `sharp` no upload (remoção de EXIF + redimensionamento seguro max 2400px).
- Documentação `docs/operacao-producao.md` com exemplos de cron externo.


# Task 18-05 — Header HSTS em Produção e Criptografia S3

- **Fase:** Phase 18 — Security Hardening & RKSpace Platform Cleanup
- **Status:** Concluída
- **Spec:** `specs/008-security-hardening-and-rkspace-cleanup/spec.md` (SR-05)
- **Tasks SpecKit:** T162

## Objetivo
Incluir `Strict-Transport-Security` nas respostas de produção e propagar `ContentType` + `ServerSideEncryption: "AES256"` nos uploads para S3/R2.

## Critérios de Aceite
- `getSecurityHeaders(true)` inclui `Strict-Transport-Security`.
- `S3StorageAdapter.put()` envia `ContentType` (quando informado) e `ServerSideEncryption: "AES256"`.
- Testes em `src/lib/security/headers.test.ts` passam.


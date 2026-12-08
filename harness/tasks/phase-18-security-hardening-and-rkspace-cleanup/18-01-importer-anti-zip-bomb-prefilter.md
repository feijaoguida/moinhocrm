# Task 18-01 — Proteção Anti-Zip Bomb Pré-Descompressão no Importador

- **Fase:** Phase 18 — Security Hardening & RKSpace Platform Cleanup
- **Status:** Concluída
- **Spec:** `specs/008-security-hardening-and-rkspace-cleanup/spec.md` (SR-01)
- **Tasks SpecKit:** T158

## Objetivo
Impedir consumo excessivo de RAM (OOM DoS) no `extractSafeZipEntries()` validando contagem de entradas, caminhos inseguros, tamanho individual e tamanho total descomprimido via callback `filter` antes de inflar cada arquivo no `unzipSync`.

## Critérios de Aceite
- `unzipSync(zipBytes, { filter })` rejeita entradas acima dos limites antes da alocação em memória.
- Checagens pós-descompressão permanecem ativas contra cabeçalhos ZIP forjados.
- Testes unitários em `src/modules/importer/zip-security.test.ts` passam.


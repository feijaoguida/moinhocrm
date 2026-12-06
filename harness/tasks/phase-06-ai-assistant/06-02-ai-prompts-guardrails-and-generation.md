# Tarefa 06-02 — Prompts Versionados, Guardrails, Cotas e Serviço de Geração

- **Fase:** Phase 06 — AI Assistant
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar prompts versionados com regras anti-alucinação, validação Zod das entradas/saídas, controle de cota mensal por tenant e fluxo obrigatório de revisão humana.

## Implementação realizada
1. **Prompts e Contratos (`src/modules/ai/prompts.ts`, `metadata.ts`):**
   - `AI_PROMPT_VERSION = "v1.0"`, 8 tipos de tarefa (`AI_TASK_TYPES`), schemas `aiGenerationInputSchema` e `aiGenerationOutputSchema`, e `buildEditorialPrompts`.
2. **Serviço (`src/modules/ai/service.ts`):**
   - `getTenantAIConfig` (nunca expõe chave criptografada ou descriptografada), `updateTenantAIConfig`, `generateEditorialDraft` (verifica cota antes da chamada externa fora de transação e grava sempre como `PENDING_REVIEW` com alertas quando faltarem fatos confirmados), `listAIGenerations` e `reviewAIGeneration` (`ACCEPTED` / `DISCARDED` + auditoria).


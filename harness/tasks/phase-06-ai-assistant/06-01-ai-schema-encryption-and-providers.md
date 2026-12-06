# Tarefa 06-01 — Schema de IA, Criptografia Autenticada e Provedores

- **Fase:** Phase 06 — AI Assistant
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Modelar configurações e gerações de IA por tenant, implementar criptografia autenticada AES-256-GCM para chaves de API e definir interface agnóstica de provedor.

## Implementação realizada
1. **Schema e Migration (`add_ai_assistant`):**
   - Enum `AIGenerationStatus` (`PENDING_REVIEW`, `ACCEPTED`, `DISCARDED`, `FAILED`).
   - Modelos `AIProviderConfig` (uma configuração por tenant, `encryptedApiKey`, `monthlyTokenQuota`) e `AIGeneration` (histórico de prompts/respostas/tokens/status de revisão).
2. **Criptografia (`src/lib/security/crypto.ts`):**
   - `encryptSecret` e `decryptSecret` com AES-256-GCM e derivação de chave a partir de `AI_ENCRYPTION_KEY`.
3. **Provedores (`src/modules/ai/providers.ts`):**
   - Interface `AIProviderAdapter`, `OpenAICompatibleAdapter` (timeout + retry único em 5xx + saída JSON validada) e `EditorialAssistAdapter` (rascunhos estruturados determinísticos baseados em fatos confirmados).

## Testes e validações executados
- `src/lib/security/crypto.test.ts` — passou (round-trip AES-256-GCM, rejeição de chave errada e adulteração).


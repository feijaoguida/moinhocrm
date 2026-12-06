# Tarefa 00-02 — Configurar tooling de qualidade

- **Fase:** Phase 00 — Foundation
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Configurar formatação padronizada (Prettier), executor de testes automatizados (Vitest) com suporte ao alias `@/*` e script unificado de verificação (`check`).

## Implementação realizada
1. **Dependências de desenvolvimento:**
   - Instalado `prettier` (`3.10.2`) e `vitest` (`5.1.2`).
2. **Prettier:**
   - Criado `.prettierrc` com estilo padrão do projeto (`semi: true`, `singleQuote: false`, `tabWidth: 2`, `trailingComma: "all"`, `printWidth: 100`).
   - Criado `.prettierignore` ignorando `.next`, `node_modules`, `pnpm-lock.yaml`, `out`, `build`, `coverage`, `docs` e `harness`.
3. **Vitest:**
   - Criado `vitest.config.ts` com ambiente `node`, alias `@` apontando para `./src`, padrão de testes `src/**/*.test.ts` e `src/**/*.test.tsx`.
4. **Scripts e teste smoke:**
   - Adicionados em `package.json`: `format`, `format:check`, `test`, `test:watch` e `check` (`pnpm lint && pnpm typecheck && pnpm format:check && pnpm test`).
   - Criado helper `src/lib/app-info.ts` e teste `src/lib/app-info.test.ts` validando resolução do alias `@/lib/app-info`.

## Arquivos criados/modificados principais
- `package.json`, `pnpm-lock.yaml`
- `.prettierrc`, `.prettierignore`, `vitest.config.ts`
- `src/lib/app-info.ts`, `src/lib/app-info.test.ts`
- `harness/docs/decisions.md` (`ADR-004`)

## Testes e validações executados
- `pnpm format` — **passou** (código de saída 0).
- `pnpm check` (`pnpm lint && pnpm typecheck && pnpm format:check && pnpm test`) — **passou** (1 arquivo de teste, 1 teste passando).
- `pnpm build` — **passou** (código de saída 0).


# Tarefa 00-01 — Inspecionar ambiente e inicializar aplicação

- **Fase:** Phase 00 — Foundation
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Inspecionar o repositório e o ambiente de desenvolvimento, inicializar o repositório Git e a aplicação base Next.js (App Router + TypeScript `strict`) com `pnpm`, e regularizar os arquivos iniciais do harness sem antecipar tooling avançado (`00-02`), estrutura modular (`00-03`) ou fases futuras.

## Implementação realizada
1. **Inspeção do ambiente e repositório:**
   - Verificado que apenas `docs/` existia na raiz, sem `.git`, `README.md`, `docs/MEMORY.md` ou `harness/`.
   - Verificadas versões do ambiente: Node.js `v24.14.0`, `pnpm` `12.5.1`, `npm` `11.9.0`, `yarn` `1.22.22`, `git` `2.43.0`, `docker` `29.4.0`, `docker compose` `v5.1.3` (`psql` ausente no host).
2. **Inicialização Git e Next.js:**
   - Inicializado repositório Git com `git init`.
   - Inicializado projeto Next.js `16.5.0` com `--ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm`.
   - Atualizado `package.json` (`"name": "moinhocms"` e script `"typecheck": "tsc --noEmit"`).
   - Validado `"strict": true` em `tsconfig.json`.
   - Substituída a página inicial padrão (`src/app/layout.tsx` e `src/app/page.tsx`) por Server Component neutro em `pt-BR` sem dados fictícios ou links vazios.
3. **Documentação e harness:**
   - Criado `README.md` na raiz.
   - Criado `docs/MEMORY.md`.
   - Criado `harness/docs/decisions.md` (ADRs 001, 002 e 003).
   - Criado este arquivo de tarefa e atualizado `docs/PROGRESS.md`.

## Arquivos criados/modificados principais
- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.gitignore`, `next-env.d.ts`
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- `AGENTS.md` (gerado pelo `create-next-app`)
- `README.md`, `docs/MEMORY.md`, `docs/PROGRESS.md`
- `harness/docs/decisions.md`, `harness/tasks/phase-00-foundation/00-01-bootstrap-and-repository.md`

## Testes e validações executados
- `pnpm lint` — **passou** (código de saída 0).
- `pnpm typecheck` (`tsc --noEmit`) — **passou** (código de saída 0).
- `pnpm build` (`next build`) — **passou** (código de saída 0; rotas `/` e `/_not-found` geradas).


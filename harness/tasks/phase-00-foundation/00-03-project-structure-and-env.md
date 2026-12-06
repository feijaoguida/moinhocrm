# Tarefa 00-03 — Estrutura modular e variáveis de ambiente

- **Fase:** Phase 00 — Foundation
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Estabelecer a estrutura modular inicial prevista em `docs/architecture.md`, configurar validação server-side de variáveis de ambiente com Zod, utilitários base de resposta HTTP, headers de segurança no `next.config.ts` e endpoint `/api/health`.

## Implementação realizada
1. **Dependência Zod:**
   - Instalado `zod` (`4.6.7`).
2. **Estrutura modular e App Router:**
   - Movida a página inicial para o route group `src/app/(public)/page.tsx`.
   - Criados diretórios estruturais com `.gitkeep`: `src/components/ui`, `src/components/shared`, `src/modules`, `src/server/dal`, `src/server/policies` e `src/server/services`.
3. **Variáveis de ambiente server-side:**
   - Criado `src/lib/env/index.ts` com `serverEnvSchema`, `parseServerEnv` e `getServerEnv`, tratando strings vazias em campos opcionais (`DATABASE_URL`, `JWT_SECRET`, `AI_ENCRYPTION_KEY`) como `undefined`.
   - Criado `.env.example` documentando variáveis iniciais e porta `5438` para PostgreSQL local (pois portas `5432`–`5437` já estão em uso no ambiente).
   - Liberado `!.env.example` no `.gitignore`.
4. **HTTP, Segurança e Health:**
   - Criado `src/lib/http/responses.ts` (`okJson`, `errorJson` com `Cache-Control: no-store`).
   - Criado `src/lib/security/headers.ts` (`BASE_SECURITY_HEADERS`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) e configurado `headers()` em `next.config.ts`.
   - Criado `src/app/api/health/route.ts` retornando `{ status: "ok", app: "moinhocms", timestamp }` com `Cache-Control: no-store`.
5. **Testes:**
   - Criados `src/lib/env/index.test.ts`, `src/lib/http/responses.test.ts` e `src/app/api/health/route.test.ts`.

## Arquivos criados/modificados principais
- `package.json`, `pnpm-lock.yaml`, `.gitignore`, `.env.example`, `next.config.ts`
- `src/app/(public)/page.tsx` (movido de `src/app/page.tsx`)
- `src/app/api/health/route.ts`, `src/app/api/health/route.test.ts`
- `src/lib/env/index.ts`, `src/lib/env/index.test.ts`
- `src/lib/http/responses.ts`, `src/lib/http/responses.test.ts`
- `src/lib/security/headers.ts`
- `.gitkeep` em `src/components/{ui,shared}`, `src/modules`, `src/server/{dal,policies,services}`

## Testes e validações executados
- `pnpm exec next typegen` — **passou** (regenerou `.next/types` após mover `page.tsx`).
- `pnpm check` (`pnpm lint && pnpm typecheck && pnpm format:check && pnpm test`) — **passou** (4 arquivos de teste, 10 testes passando).
- `pnpm build` — **passou** (código de saída 0; rotas `/`, `/_not-found` e `/api/health`).


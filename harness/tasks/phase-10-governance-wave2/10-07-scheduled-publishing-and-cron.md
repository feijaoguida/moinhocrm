# Tarefa 10-07 — Agendamento Confiável de Publicação (`SCHEDULED`)

- **Fase:** Phase 10 — Editorial Governance & Productivity (Onda 2)
- **SpecKit:** `US-13` · `T049`–`T052`
- **Status:** Pendente
- **Dependências:** `10-01` (publicação com `publishedRevisionId`)
- **Migração Prisma:** Nenhuma (`scheduledFor` já existe em `Page` e `Article`)
- **Pacotes NPM:** Nenhum

## Objetivo
Ativar o fluxo completo de agendamento (`ContentStatus.SCHEDULED`) para Páginas e Artigos com seletor de data/hora (`America/Sao_Paulo`) no painel administrativo e rotina de publicação idempotente via endpoint cron autenticado.

## O que já existe (reutilizar)
- `Page.scheduledFor` e `Article.scheduledFor` em `prisma/schema.prisma`.
- `setPageStatus` em `src/modules/pages/service.ts` já valida `SCHEDULED` com data futura.

## Arquivos previstos
- `src/lib/env/index.ts` e `.env.example`
- `src/modules/content/service.ts`
- `src/modules/pages/scheduler.ts` *(novo)*
- `src/modules/pages/scheduler.test.ts` *(novo)*
- `src/app/api/internal/cron/publish-scheduled/route.ts` *(novo)*
- `src/components/admin/pages-manager.tsx`
- `src/components/admin/articles-manager.tsx`
- `docs/PROGRESS.md` e `docs/MEMORY.md`

## Plano técnico detalhado

### 1. Env e Backend / Cron Idempotente
- Adicionar `CRON_SECRET` opcional (mínimo 32 caracteres via `optionalSecret`) em `src/lib/env/index.ts` e `.env.example`.
- Garantir que `updateArticle` / `createArticle` (`src/modules/content/service.ts`) suporte `status: "SCHEDULED"` e `scheduledFor` futuro (validado por Zod).
- Criar `publishDueScheduledContent(now = new Date())` (`src/modules/pages/scheduler.ts`):
  - Busca `Page` e `Article` com `status = ContentStatus.SCHEDULED` e `scheduledFor <= now` (limitado em lotes seguros).
  - Para cada `Page`, atualiza atomicamente apenas se ainda estiver `SCHEDULED` (`updateMany` / transação idempotente), cria `PageRevision` com snapshot completo, define `publishedRevisionId`, `publishedAt = page.scheduledFor`, `scheduledFor = null`, `hasUnpublishedChanges = false` e grava `AuditLog` (`scheduler.publish`).
  - Para cada `Article`, transiciona atomicamente para `PUBLISHED`, define `publishedAt = article.scheduledFor`, `scheduledFor = null` e grava `AuditLog` (`scheduler.publish`).
- Criar `POST /api/internal/cron/publish-scheduled`:
  - Verifica `CRON_SECRET` configurado; valida `Authorization: Bearer <token>` usando `crypto.timingSafeEqual` (retorna `401` se inválido, `503` se `CRON_SECRET` ausente).

### 2. UI
- Adicionar opção **Agendar publicação** com input `datetime-local` (interpretado no fuso do tenant `America/Sao_Paulo`) e badge `Agendada para DD/MM/AAAA HH:mm` em `pages-manager.tsx` e `articles-manager.tsx`.

## Segurança e Next.js 16.5
- Endpoint cron protegido por segredo em tempo constante; não usa sessão de usuário e não confia em parâmetros de entrada do cliente.
- Execuções concorrentes ou repetidas do cron não devem gerar revisões duplicadas.

## Testes e validação
- Criar `src/modules/pages/scheduler.test.ts` testando publicação vencida, preservação de agendamentos futuros, idempotência ao reexecutar e rejeição `401` sem `CRON_SECRET`.
- Executar `pnpm check`, `pnpm build` e atualizar `docs/PROGRESS.md` e `docs/MEMORY.md`.

## Critérios de aceite
- Páginas e artigos agendados ficam ocultos do site público até o horário programado e são publicados exatamente uma vez após o vencimento via cron.


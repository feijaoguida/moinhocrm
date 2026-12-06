# Tarefa 01-01 — Configurar PostgreSQL, Prisma e schema base de tenancy e auth

- **Fase:** Phase 01 — Tenancy & Auth
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Subir instância PostgreSQL 16 local via Docker Compose, configurar Prisma 6 e criar a primeira migration versionada com o schema base de multi-tenancy, usuários, papéis/permissões, sessões e auditoria.

## Implementação realizada
1. **PostgreSQL local:**
   - Criado `docker-compose.yml` com `postgres:16-alpine` na porta `5438:5432`, volume `moinhocms_pgdata` e healthcheck `pg_isready`.
   - Criado `.env` local (ignorado pelo Git) com `DATABASE_URL` na porta `5438` e segredos aleatórios `JWT_SECRET` e `AI_ENCRYPTION_KEY`.
2. **Dependências e pnpm:**
   - Instalados `@prisma/client@^6` (`6.19.3`), `jose` (`6.2.19`), `prisma@^6` (`6.19.3`), `tsx` (`4.23.15`) e `@types/node@^24` (`24.19.4`).
   - Aprovados build scripts necessários (`@prisma/client`, `@prisma/engines`, `prisma`, `esbuild`) em `pnpm-workspace.yaml`.
3. **Schema e Migration:**
   - Criado `prisma/schema.prisma` com enums (`TenantStatus`, `DomainStatus`, `MembershipStatus`) e modelos (`Tenant`, `Domain`, `User`, `Role`, `Permission`, `RolePermission`, `Membership`, `Session`, `AuditLog`) com foreign keys, `onDelete` explícitos, constraints compostas e índices.
   - Aplicada migration `20261204223221_init_tenancy_auth`.
   - Adicionados scripts `db:generate`, `db:migrate` e `db:seed` em `package.json`.
   - Criado singleton server-side em `src/lib/prisma/index.ts`.

## Arquivos criados/modificados principais
- `docker-compose.yml`, `pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`
- `prisma/schema.prisma`, `prisma/migrations/20261204223221_init_tenancy_auth/migration.sql`
- `src/lib/prisma/index.ts`

## Testes e validações executados
- `docker compose up -d` — container `moinhocms-postgres` saudável.
- `pnpm exec prisma migrate dev --name init_tenancy_auth` — migration aplicada e Prisma Client gerado.


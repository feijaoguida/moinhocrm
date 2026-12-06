# Tarefa 10-03 — Gestão de Usuários, Auditoria, Configurações Gerais e Sidebar Filtrada por RBAC

- **Fase:** Phase 10 — Editorial Governance & Productivity (Onda 2)
- **SpecKit:** `US-09` · `T037`–`T040`
- **Status:** Pendente
- **Dependências:** `09-04` (campos `whatsappNumber`, `logoMediaId`, `leadNotificationEmail` em `SiteSetting`)
- **Migração Prisma:** Nenhuma
- **Pacotes NPM:** Nenhum

## Objetivo
Construir as interfaces administrativas para permissões que já existem no sistema (`users.read`, `users.manage`, `audit.read`, `settings.manage`), separar configurações institucionais de SEO técnico e filtrar a navegação lateral pelo RBAC real do usuário logado.

## O que já existe (reutilizar)
- `src/modules/auth/permissions.ts`: 22 permissões e papéis `TENANT_ADMIN`, `EDITOR`, `COMMERCIAL`.
- `src/lib/security/password.ts`: hash Argon2id nativo.
- `src/modules/audit/service.ts` e modelo `AuditLog`.
- `src/components/admin/admin-shell.tsx` e `src/components/admin/admin-sidebar-nav.tsx`.

## Arquivos previstos
- `src/modules/users/service.ts` *(novo)*
- `src/modules/users/service.test.ts` *(novo)*
- `src/app/api/admin/users/route.ts` *(novo)*
- `src/app/api/admin/users/[membershipId]/route.ts` *(novo)*
- `src/app/api/admin/roles/route.ts` *(novo)*
- `src/app/api/admin/audit/route.ts` *(novo)*
- `src/modules/seo/service.ts`
- `src/app/(admin)/admin/users/page.tsx` *(novo)*
- `src/components/admin/users-manager.tsx` *(novo)*
- `src/app/(admin)/admin/audit/page.tsx` *(novo)*
- `src/components/admin/audit-viewer.tsx` *(novo)*
- `src/app/(admin)/admin/settings/page.tsx` *(novo)*
- `src/components/admin/settings-manager.tsx` *(novo)*
- `src/components/admin/admin-shell.tsx`
- `src/components/admin/admin-sidebar-nav.tsx`
- `src/components/admin/seo-manager.tsx`

## Plano técnico detalhado

### 1. Backend / API
- Criar `src/modules/users/service.ts`:
  - `listTenantMembers(tenantId)`: lista `Membership` + `User` (sem `passwordHash`) + `Role`.
  - `listTenantRoles(tenantId)`: lista papéis do tenant.
  - `createTenantUser(ctx, input)`: valida e-mail, cria/vincula `User` com senha inicial forte (Argon2id), cria `Membership` no `ctx.tenantId` e grava `AuditLog` (`users.create`).
  - `updateTenantMember(ctx, membershipId, input)`: permite alterar `roleId`, `status` (`ACTIVE`/`SUSPENDED`) ou redefinir senha; **trava transacional impedindo suspender ou rebaixar o último `TENANT_ADMIN` ativo do tenant** (retorna `AppDomainError` HTTP `409`).
- Criar Route Handlers `/api/admin/users/**` (`users.read`/`users.manage`) e `/api/admin/roles` (`users.read`).
- Criar `GET /api/admin/audit` (`requirePermission("audit.read")`) listando `AuditLog` do `ctx.tenantId` com filtros `action`, `resource`, `actorUserId` e `limit <= 100`.
- Estender `updateSiteSettingsSchema` (`src/modules/seo/service.ts`) para aceitar `tagline`, `whatsappNumber`, `logoMediaId` (validando existência no `ctx.tenantId`), `socialLinks` (URLs HTTPS validadas) e `leadNotificationEmail`.

### 2. UI e Sidebar RBAC
- Criar `/admin/users` (`UsersManager`), `/admin/audit` (`AuditViewer` somente leitura) e `/admin/settings` (`SettingsManager` com dados da marca, logo via `MediaPicker`, tagline, contatos, WhatsApp, redes sociais e e-mail de leads — mantendo em `/admin/seo` apenas indexação, crawlers, Analytics/Verification e redirects).
- Atualizar `AdminShell` para passar `permissions={auth.permissions}` para `AdminSidebarNav`; filtrar cada item e grupo de `NAV_GROUPS` por `requiredPermission` (ex.: `pages.read`, `articles.manage`, `media.read`, `products.read`, `campaigns.manage`, `leads.read`, `seo.manage`, `ai.use`, `settings.manage`, `users.read`, `audit.read`).

## Segurança e Next.js 16.5
- Todas as novas páginas admin devem envolver leituras de sessão/cookies em `<Suspense>`.
- Nunca retornar `passwordHash` ou `encryptedApiKey` nas consultas de usuário/configuração.

## Testes e validação
- Criar `src/modules/users/service.test.ts` testando criação de usuário, troca de papel, bloqueio do último `TENANT_ADMIN` (`409`) e isolamento cross-tenant.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Administrador cria/edita usuários e consulta auditoria do próprio tenant; último admin não pode ser bloqueado.
- Sidebar exibe apenas módulos permitidos ao papel do usuário logado.
- `/admin/settings` controla marca, logo, contatos, WhatsApp, redes sociais e destinatário de leads.


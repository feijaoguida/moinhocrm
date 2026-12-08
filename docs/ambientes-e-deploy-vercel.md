# Ambientes, Roteamento Multi-Tenant e Deploy na Vercel — RKSpace

Este guia detalha como operar o sistema nos **3 ambientes** (**Local**, **Homologação** e **Produção**) usando a arquitetura híbrida de domínios (path, subdomínio e domínio próprio) e o portal **`/backoffice`** do Super Admin.

---

## 1. Como funciona o Roteamento Multi-Tenant Híbrido

O servidor resolve cada tenant automaticamente em `src/proxy.ts` + `src/modules/tenants/resolve-tenant.ts` seguindo esta ordem de prioridade:

1. **Path no domínio raiz (`https://rkspace.vercel.app/<slug>`):**
   - Funciona imediatamente no subdomínio gratuito `.vercel.app` (que não aceita wildcard `*.vercel.app`).
   - O `src/proxy.ts` valida se o primeiro segmento não é reservado (`admin`, `backoffice`, `api`, `equipamentos`, `conteudos`, `projetos`, `contato`, `preview`, `robots.txt`, `sitemap.xml`) e se corresponde a um `Tenant.slug` cadastrado, reescrevendo internamente e propagando `basePath`.
2. **Domínio próprio (`https://empresa1.com.br`):**
   - Resolvido por match exato na tabela `Domain` (`status = ACTIVE`, `verifiedAt != null`, `tenant.status = ACTIVE`).
   - Provisionado e verificado automaticamente na Vercel via `src/lib/vercel/domains.ts` (Vercel Domains REST API).
3. **Subdomínio do SaaS (`https://empresa1.sistemasaas.com.br` ou `http://empresa1.localhost:3000`):**
   - Ativo automaticamente quando `APP_ROOT_DOMAIN` for um domínio próprio com wildcard DNS (`*.sistemasaas.com.br`) ou em desenvolvimento local via `*.localhost`.

---

## 2. Ambiente Local (Desenvolvimento e Simulação Completa)

### Configuração base
1. Suba o PostgreSQL local (`docker compose up -d` → porta `5438`).
2. Copie `.env.example` para `.env` e garanta:
   ```env
   NODE_ENV=development
   APP_ENV=local
   APP_URL=http://localhost:3000
   APP_ROOT_DOMAIN=localhost
   DEFAULT_TENANT_HOST=localhost
   VERCEL_DOMAINS_MODE=mock
   ```
3. Rode `pnpm exec prisma migrate deploy` e `pnpm db:seed`.

### Simulando os 3 modos localmente
- **Modo Path:** acesse `http://localhost:3000/empresa1` (após criar o tenant `empresa1` no `/backoffice`).
- **Modo Subdomínio (nativo no navegador em Linux/macOS/Windows):** acesse `http://empresa1.localhost:3000`.
- **Modo Domínio Próprio:**
  1. Adicione `127.0.0.1 empresa1.local` em `/etc/hosts`.
  2. No `/admin/domains` do tenant (ou `/backoffice/tenants/[id]`), adicione `empresa1.local` e clique em **Verificar DNS** (`VERCEL_DOMAINS_MODE=mock` aprova imediatamente).
  3. Acesse `http://empresa1.local:3000`.

---

## 3. Ambiente de Homologação (Vercel Preview / Branch `staging`)

Mantenha um único projeto na Vercel com uma branch dedicada **`staging`** (ou `homolog`):

1. **Git & Domínio fixo na Vercel:**
   - Em **Project Settings → Domains**, vincule um domínio fixo à branch `staging` (ex.: `rkspace-homolog.vercel.app`).
2. **Banco e Storage isolados (NUNCA compartilhar com Produção):**
   - Crie uma branch separada no **Neon Postgres** (`staging`).
   - Conecte um **Vercel Blob Store** dedicado de homologação ao Environment `Preview` (recomendado — injeta `BLOB_READ_WRITE_TOKEN` automaticamente; mantenha `MEDIA_STORAGE_DRIVER=auto` ou omitido, ou `vercel-blob`) ou configure um bucket S3/R2 exclusivo (`MEDIA_STORAGE_DRIVER=s3`).
3. **Variáveis no Environment `Preview` (ou Custom Environment `Staging`) da Vercel:**
   ```env
   APP_ENV=staging
   APP_URL=https://rkspace-homolog.vercel.app
   APP_ROOT_DOMAIN=rkspace-homolog.vercel.app
   DEFAULT_TENANT_HOST=rkspace-homolog.vercel.app
   VERCEL_DOMAINS_MODE=mock
   DATABASE_URL=<connection-string-neon-staging>
   JWT_SECRET=<segredo-32+-chars-homolog>
   AI_ENCRYPTION_KEY=<segredo-32+-chars-homolog>
   CRON_SECRET=<segredo-32+-chars-homolog>
   # Recomendado na Vercel (injetado ao conectar um Blob Store ao projeto):
   MEDIA_STORAGE_DRIVER=auto
   BLOB_READ_WRITE_TOKEN=<injetado-pela-vercel-blob-store>
   # Ou alternativa S3/R2:
   # MEDIA_STORAGE_DRIVER=s3
   # S3_BUCKET=<bucket-homolog>
   ```
   > **Importante:** mantenha `VERCEL_DOMAINS_MODE=mock` em Homologação para testar o fluxo de cadastro/verificação de DNS no painel sem registrar domínios reais no projeto da Vercel.

---

## 4. Ambiente de Produção (Vercel / Branch `main`)

### Fase A — Usando `rkspace.vercel.app` (Modo Path `/empresa1`)
1. **Variáveis no Environment `Production` da Vercel:**
   ```env
   APP_ENV=production
   APP_URL=https://rkspace.vercel.app
   APP_ROOT_DOMAIN=rkspace.vercel.app
   DEFAULT_TENANT_HOST=rkspace.vercel.app
   VERCEL_DOMAINS_MODE=live
   VERCEL_API_TOKEN=<token-da-conta-vercel>
   VERCEL_PROJECT_ID=<id-do-projeto-vercel>
   VERCEL_TEAM_ID=<id-do-time-se-houver>
   DATABASE_URL=<connection-string-neon-producao>
   # Storage de mídia (recomendado: Vercel Dashboard -> Storage -> Blob -> Connect Project)
   # Com BLOB_READ_WRITE_TOKEN conectado, MEDIA_STORAGE_DRIVER=auto (ou omitido) ativa Vercel Blob automaticamente.
   # NUNCA defina MEDIA_STORAGE_DRIVER=local na Vercel.
   MEDIA_STORAGE_DRIVER=auto
   BLOB_READ_WRITE_TOKEN=<injetado-pela-vercel-blob-store>
   # Alternativa S3/R2:
   # MEDIA_STORAGE_DRIVER=s3
   # S3_BUCKET=<bucket-producao>
   ```
2. Os clientes criados via `/backoffice` já entram no ar imediatamente em:
   - `https://rkspace.vercel.app/empresa1`
   - `https://rkspace.vercel.app/empresa2`
3. Caso um cliente compre um domínio próprio no **Registro.br** (`empresa1.com.br`), ele (ou o Super Admin) cadastra o domínio no painel, copia os registros `A` (`76.76.21.21`) / `CNAME` (`cname.vercel-dns.com`) / `TXT _vercel`, aplica na zona DNS do Registro.br e clica em **Verificar DNS**. A Vercel emite o certificado HTTPS automaticamente.

### Fase B — Migração futura para o Domínio Próprio da RKSpace (`rkspace.com.br`)
Quando o domínio oficial da plataforma estiver ativo (ex.: `rkspace.com.br`):
1. Adicione `rkspace.com.br` e o wildcard `*.rkspace.com.br` em **Vercel → Project Settings → Domains** (apontando o DNS do domínio na Vercel / Registro.br conforme instruído pela Vercel).
2. Atualize apenas 3 variáveis de ambiente em Produção na Vercel e faça Redeploy:
   ```env
   APP_URL=https://rkspace.com.br
   APP_ROOT_DOMAIN=rkspace.com.br
   DEFAULT_TENANT_HOST=rkspace.com.br
   ```
3. A partir desse momento, todos os tenants passam a funcionar automaticamente em `https://empresa1.rkspace.com.br`, mantendo compatibilidade com `/empresa1` e com os domínios próprios (`empresa1.com.br`).

---

## 5. Operação do Super Admin (`/backoffice`) e Isolamento do `/admin`

- **Acesso independente do Super Admin:** `/backoffice/login` (`POST /api/backoffice/auth/login`), exclusivo para usuários com `User.isPlatformAdmin = true`. Super Admins operam com `SessionScope.PLATFORM` (`activeTenantId = null`) e **não possuem vínculos `Membership` em tenants**.
- **Provisionamento e CRUD completo de clientes:** em `/backoffice/tenants`, cadastre empresa, slug e administrador inicial. Em `/backoffice/tenants/[id]`, o Super Admin edita dados (inclusive `slug`, `locale` e `timezone`), gerencia domínios DNS, realiza CRUD completo dos usuários do tenant e pode excluir o tenant permanentemente digitando o `confirmSlug`.
- **Modo Suporte auditado:** ao acionar **"Acessar Admin em Modo Suporte"** em `/backoffice/tenants/[id]`, a sessão muda temporariamente para `SessionScope.PLATFORM_IMPERSONATION` sem criar `Membership`, abrindo `/<slug>/admin` com banner laranja de suporte e botão para encerrar e retornar ao `/backoffice`.
- **Acesso exclusivo de `/admin` por empresa/domínio:** o `/admin` na raiz da plataforma (`https://rkspace.vercel.app/admin` ou `http://localhost:3000/admin`) exibe apenas tela neutra orientando acesso via `/<slug>/admin`, `<slug>.dominio/admin` ou `<dominio-proprio>/admin`. Login e sessão validam estritamente `session.activeTenantId === requestTenant.tenantId`.
- **Leads Comerciais do SaaS:** em `/backoffice/leads`, o Super Admin acompanha todas as solicitações recebidas pela página de venda do SaaS na raiz (`/`), registra notas/status e pode acionar **"+ Provisionar Tenant"** com os dados pré-preenchidos.

---

## 6. Runbook de Cutover — Raiz SaaS (`/`), Migração `moinho` → `moinhomaquinas` e Fase 15

Ao publicar em **Homologação** (`staging`) e depois em **Produção** (`main`), execute nesta ordem apontando para o banco Neon do respectivo ambiente:

1. **Aplicar migrations pendentes (`PlatformLead` e `SessionScope`):**
   ```bash
   npx prisma migrate deploy
   ```
2. **Executar os scripts idempotentes de cutover e desacoplamento de Super Admins:**
   ```bash
   pnpm db:migrate-moinhomaquinas
   pnpm db:detach-superadmin-memberships
   ```
   - `db:migrate-moinhomaquinas`: renomeia `slug: "moinho"` → `"moinhomaquinas"` e remove vínculos de `Domain` em hosts raiz da plataforma.
   - `db:detach-superadmin-memberships`: remove vínculos `Membership` residuais de contas `User.isPlatformAdmin = true` e reseta sessões `PLATFORM`.
3. **Smoke test pós-deploy:**
   - `https://rkspace.vercel.app/` → exibe a **Landing Page da RKSpace**.
   - `https://rkspace.vercel.app/admin` → bloqueado com tela neutra exigindo `/<slug>/admin` ou domínio próprio.
   - `https://rkspace.vercel.app/moinhomaquinas` → exibe o **site completo da Moinho Máquinas** (com tema industrial Grafite & Laranja).
   - `https://rkspace.vercel.app/moinhomaquinas/admin/login` → autentica apenas usuários vinculados ao tenant `moinhomaquinas` no tema do tenant.
   - `https://rkspace.vercel.app/backoffice/login` → autentica o Super Admin no tema RKSpace.
   - `https://rkspace.vercel.app/moinho` → redireciona com HTTP `308` para `/moinhomaquinas`.
   - `https://rkspace.vercel.app/robots.txt` e `/sitemap.xml` → retornam SEO da raiz RKSpace; `/moinhomaquinas/robots.txt` e `/moinhomaquinas/sitemap.xml` retornam SEO do tenant.

---

## 7. Fase 16 — Temas Globais/Por Site, Planos, Landing CMS, Logs de Erros e Importador `.zip`

- **Migration (`20261207163000_add_platform_settings_plans_error_logs`):** adiciona `PlatformSetting`, `PlatformPlan`, `enum ErrorLogLevel`, `SystemErrorLog`, `SiteSetting.themeTokens` e `SiteSetting.faviconMediaId`. Aplicar em Homologação e Produção com `npx prisma migrate deploy` e garantir seed inicial dos planos com `pnpm db:seed`.
- **Dependência `fflate` (ADR-026):** biblioteca pure-JS sem acesso nativo para parsing seguro em memória de pacotes `.zip` no importador controlado (`/backoffice/importer`). Não exige variáveis de ambiente extras.
- **Cron de Reciclagem Automática de Logs:** agendar `POST /api/internal/cron/recycle-error-logs` (ou `GET` para Vercel Cron) com header `Authorization: Bearer <CRON_SECRET>`, respeitando `errorLogAutoRecycleEnabled`, `errorLogRetentionDays` e `errorLogMaxRows` configurados em `/backoffice/settings`.

---

## 8. Fase 17 — Checklist de Alterações na Vercel para Cutover `moinhocrm` → `RKSpace`

Ao publicar a Fase 17 na Vercel:
1. **Projeto / Domínio Vercel (opcional se quiser mudar a URL gratuita):**
   - Em **Project Settings → General → Project Name**, renomear de `moinhocrm` para `rkspace` (ou manter o projeto e atualizar em **Settings → Domains** adicionando `rkspace.vercel.app` / `rkspace.com.br` + `*.rkspace.com.br`).
   - Se o nome/ID do projeto mudar ou criar um novo projeto, atualizar `VERCEL_PROJECT_ID` nas variáveis de ambiente.
2. **Variáveis de Ambiente (`Production` e `Preview`):**
   - `APP_URL`: atualizar de `https://moinhocrm.vercel.app` para `https://rkspace.vercel.app` (ou `https://rkspace.com.br`).
   - `APP_ROOT_DOMAIN`: atualizar para `rkspace.vercel.app` (ou `rkspace.com.br`).
   - `DEFAULT_TENANT_HOST`: atualizar para `rkspace.vercel.app` (ou `rkspace.com.br`).
   - `SMTP_FROM` / `PLATFORM_LEAD_NOTIFICATION_EMAIL` (se configuradas): atualizar para o remetente/e-mail da marca RKSpace (ex.: `no-reply@rkspace.com.br`).
3. **Banco de Dados (Neon / Vercel Postgres):**
   - Executar `npx prisma migrate deploy` apontando para o banco de Homologação e depois para o de Produção para aplicar `20261207180000_rebrand_platform_rkspace` (que atualiza os defaults de `PlatformSetting` para `RKSpace` e tema `rkspace-saas` sem alterar nenhum dado dos tenants).
   - Se a landing page já tiver sido salva manualmente no `/backoffice/landing` antes deste deploy, revisar ou clicar em **"Restaurar Padrões"** em `/backoffice/landing` para adotar os textos oficiais da RKSpace.
4. **Sessões / Cookies:**
   - Os cookies de autenticação passam a usar `rkspace_access` e `rkspace_refresh`. Usuários logados antes do deploy apenas farão novo login (tokens JWT antigos ainda são aceitos caso o cookie antigo seja enviado, e o logout limpa ambos).




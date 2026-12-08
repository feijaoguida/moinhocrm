# Guia de Operação em Produção — Moinho CMS

## 1. Variáveis de Ambiente Obrigatórias e Opcionais

Consulte `.env.example` para a lista completa e [`docs/ambientes-e-deploy-vercel.md`](ambientes-e-deploy-vercel.md) para o passo a passo de **Local, Homologação e Produção na Vercel** (roteamento multi-tenant híbrido, Vercel Domains API e `/backoffice`). Em produção:

- **Obrigatórias:** `DATABASE_URL`, `APP_URL`, `DEFAULT_TENANT_HOST`, `JWT_SECRET` (mín. 32 chars), `AI_ENCRYPTION_KEY` (mín. 32 chars).
- **SMTP (Notificação de Leads + Recuperação de Senha):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
- **Agendamento de Publicações:** `CRON_SECRET` (mín. 32 chars).
- **Storage de Mídia na Vercel — Vercel Blob (Recomendado) ou S3/R2:**
  - **Opção A — Vercel Blob:** conecte um **Blob Store** em *Vercel Dashboard → Storage → Blob → Connect Project* (injeta `BLOB_READ_WRITE_TOKEN`). Mantenha `MEDIA_STORAGE_DRIVER="auto"` (ou `"vercel-blob"`). Opcionalmente defina `VERCEL_BLOB_ACCESS="private"` ou `"public"` (se omitido, detecta automaticamente).
  - **Opção B — S3 / Cloudflare R2 (Stateless / Multi-réplica):**
    ```env
    MEDIA_STORAGE_DRIVER="s3"
    S3_BUCKET="moinho-cms-media"
    S3_REGION="auto"
    S3_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"
    S3_ACCESS_KEY_ID="..."
    S3_SECRET_ACCESS_KEY="..."
    S3_FORCE_PATH_STYLE="false"
    ```

---

## 2. Acionamento do Cron de Publicação Agendada

O endpoint `POST /api/internal/cron/publish-scheduled` é **idempotente** e protegido por `Authorization: Bearer <CRON_SECRET>` validado em tempo constante (`crypto.timingSafeEqual`).

### Opção A — Crontab Linux / VPS (a cada 2 minutos)
```cron
*/2 * * * * curl -fsS -X POST https://SEU_DOMINIO/api/internal/cron/publish-scheduled -H "Authorization: Bearer $CRON_SECRET" > /dev/null
```

### Opção B — GitHub Actions (`.github/workflows/publish-scheduled.yml`)
```yaml
name: Publish Scheduled Content
on:
  schedule:
    - cron: "*/5 * * * *"
jobs:
  trigger:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS -X POST "${{ secrets.APP_URL }}/api/internal/cron/publish-scheduled" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
```

### Opção C — Coolify / Docker Scheduled Task
- Comando: `curl -fsS -X POST http://localhost:3000/api/internal/cron/publish-scheduled -H "Authorization: Bearer $CRON_SECRET"`
- Frequência: `*/2 * * * *`

---

## 3. Otimização de Mídia

Todos os uploads de imagem (`JPEG`, `PNG`, `WebP`) passam automaticamente por `optimizeUploadedImage` (`sharp`):
- Remoção de metadados EXIF sensíveis (GPS, modelo de câmera).
- Auto-orientação respeitando a tag EXIF original.
- Redimensionamento proporcional com teto de `2400px` sem ampliar imagens menores.

---

## 4. Migração de Tenant `moinho` → `moinhomaquinas` e Raiz SaaS

A raiz da plataforma (`https://moinhocrm.vercel.app/` ou `APP_ROOT_DOMAIN`) é reservada permanentemente à **Página de Venda do MoinhoCMS** (protegida em `resolveTenantByHost` e `createTenantDomain`), enquanto o site da Moinho Máquinas opera sob `/moinhomaquinas`, subdomínio ou domínio próprio (`moinhomaquinas.com.br`).

- **Notificação SMTP de leads comerciais do SaaS (opcional):** defina `PLATFORM_LEAD_NOTIFICATION_EMAIL` (ou reutilize `SMTP_FROM` / `SMTP_USER`) para receber alertas de novos pedidos enviados pela página raiz (`POST /api/public/saas-leads`).
- **Migração de ambientes existentes:** após `npx prisma migrate deploy`, rode `pnpm db:migrate-moinhomaquinas` e `pnpm db:detach-superadmin-memberships` (ambos idempotentes) — veja o checklist completo em [`docs/ambientes-e-deploy-vercel.md`](ambientes-e-deploy-vercel.md#6-runbook-de-cutover--raiz-saas--migração-moinho--moinhomaquinas-e-fase-15).

---

## 5. Governança Independente `/backoffice` e Isolamento Estrito `/<slug>/admin`

- **Super Admin independente (`SessionScope.PLATFORM`):** autentica-se exclusivamente em `/backoffice/login` (`POST /api/backoffice/auth/login`) sem qualquer vínculo `Membership` em tenants (`pnpm db:detach-superadmin-memberships` remove vínculos legados).
- **Painel `/admin` preso ao domínio/slug:** o acesso administrativo de clientes ocorre apenas via `/<slug>/admin`, `<slug>.<APP_ROOT_DOMAIN>/admin` ou `<dominio-proprio>/admin`. A rota `/admin` na raiz da plataforma não permite login nem exibe dados de tenants.
- **Modo Suporte auditado (`SessionScope.PLATFORM_IMPERSONATION`):** o Super Admin entra no painel de um tenant pelo botão **"Acessar Admin em Modo Suporte →"** em `/backoffice/tenants/[id]` e encerra pelo banner laranja via `POST /api/backoffice/impersonation/exit`, sem gravar `Membership` na base do cliente.

---

## 6. Temas, Planos SaaS, Landing CMS, Logs de Erros e Importador `.zip` (`/backoffice`)

- **Tema Global & Temas por Tenant:** configure a identidade visual do `/backoffice/**` e da raiz SaaS (`/`) em `/backoffice/settings` (`PlatformSetting`). Cada cliente mantém seu tema independente (`themeKey` + `themeTokens` hex/fontes/bordas) editável em `/<slug>/admin/settings` ou em `/backoffice/tenants/[id]`.
- **Planos SaaS (`/backoffice/plans`):** crie, edite, reordene e desative planos (`PlatformPlan`). Planos vinculados a tenants não podem ser excluídos (`409 PLAN_IN_USE`) — desative-os (`isActive = false`) ou migre os clientes antes.
- **Landing Page da Plataforma (`/backoffice/landing`):** edite textos do Hero, módulos, vitrine, passos, planos e FAQ publicados na raiz `/` com botão **"Restaurar Padrões"** quando necessário.
- **Logs de Erros & Reciclagem (`/backoffice/logs`):** visualize falhas sanitizadas (com deduplicação 24h por `fingerprint`), marque como resolvidas ou execute reciclagem manual (`Limpar resolvidos`, `Aplicar retenção`, `Reciclar tudo`). Para limpeza automática em produção, configure um cron chamando `POST /api/internal/cron/recycle-error-logs` com `Authorization: Bearer <CRON_SECRET>`.
- **Importador Controlado de Sites (`/backoffice/importer`):** importe pacotes `.zip` estruturados (`site.json` + `assets/`) com Dry-Run obrigatório (Cenário 1), converta pacotes HTML estáticos para manifesto revisável sem executar JS (Cenário 2), ou consulte a aba **"Guia do ZIP & Prompt para IA"** (`docs/importador-sites-especificacao.md` e `docs/prompt-ia-geracao-sites-rkspace.md`).



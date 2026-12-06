# Tarefa 09-06 — Leads Operacionais, Notificação SMTP, Exportação CSV e LGPD/Honeypot

- **Fase:** Phase 09 — Usability & Backend-UI Alignment (Onda 1)
- **SpecKit:** `US-06` · `T025`–`T029`
- **Status:** Pendente
- **Dependências:** `09-04` (Migração 1 que adiciona `Lead.originPath`, `consentAccepted`, `consentAt`, `consentVersion` e `SiteSetting.leadNotificationEmail`)
- **Migração Prisma:** Usa campos da Migração 1 (`09-04`)
- **Pacotes NPM:** `nodemailer`, `@types/nodemailer`

## Objetivo
Tornar a gestão de leads operacional para o time comercial (data/hora, anotações internas, atalhos de contato, exportação CSV auditada e notificação automática por e-mail) e proteger o formulário público com honeypot anti-spam e consentimento LGPD registrado.

## O que já existe (reutilizar)
- `src/modules/leads/service.ts`: `submitPublicLead`, `listLeads`, `updateLeadStatus` (já aceita `notes` no schema e grava no Prisma).
- `src/app/api/public/leads/route.ts`: resolução por `Host`, CSRF e rate limit.
- `src/components/admin/leads-manager.tsx` e `src/components/public/quote-request-form.tsx`.

## Arquivos previstos
- `package.json` (`nodemailer`, `@types/nodemailer`)
- `.env.example` e `src/lib/env/index.ts`
- `src/lib/mail/smtp.ts` *(novo)*
- `src/modules/leads/service.ts`
- `src/app/api/public/leads/route.ts`
- `src/app/api/admin/leads/export/route.ts` *(novo)*
- `src/components/public/quote-request-form.tsx`
- `src/components/admin/leads-manager.tsx`
- `src/modules/leads/service.test.ts`

## Plano técnico detalhado

### 1. Env e Serviço SMTP (`src/lib/mail/smtp.ts`)
- Adicionar variáveis opcionais em `src/lib/env/index.ts` e `.env.example`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
- Instalar `nodemailer` e criar helper `sendLeadNotificationEmail(...)`:
  - Se `SMTP_HOST` ou destinatário (`SiteSetting.leadNotificationEmail || SiteSetting.contactEmail`) estiver ausente, retorna `{ sent: false, skipped: true }`.
  - Escapa todos os campos do lead antes de montar o HTML do e-mail para evitar HTML injection no cliente de e-mail.

### 2. Backend / API
- Atualizar `submitPublicLeadSchema` (`src/modules/leads/service.ts`):
  - Aceitar `website?: string` (honeypot), `originPath?: string`, `consentAccepted: z.literal(true)` e `consentVersion?: string` (default `"v1"`).
  - Em `POST /api/public/leads`: se `website` vier preenchido, retornar HTTP `201` silencioso (`{ accepted: true }`) sem persistir nem enviar e-mail.
  - Caso contrário, persistir o `Lead` com `consentAccepted: true`, `consentAt: new Date()`, `consentVersion` e `originPath`; em seguida disparar `sendLeadNotificationEmail` dentro de `try/catch` isolado (sem falhar a resposta `201` ao visitante se o SMTP falhar).
- Criar `GET /api/admin/leads/export`:
  - Exigir `requirePermission("leads.read")`.
  - Aceitar filtros opcionais `status`, `search`, `from`, `to`.
  - Gerar CSV UTF-8 com BOM (`\uFEFF`) para Excel e sanitizar células que comecem com `=`, `+`, `-`, `@`, `\t`, `\r` prefixando `'` (prevenção contra CSV Formula Injection).
  - Gravar `AuditLog` (`action: "leads.export"`, `resource: "lead"`).

### 3. UI
- `src/components/public/quote-request-form.tsx`:
  - Input honeypot invisível (`aria-hidden="true"`, `tabIndex={-1}`, `autoComplete="off"`, `className="sr-only"`).
  - Checkbox obrigatório de consentimento LGPD ("Concordo com o tratamento dos meus dados para retorno técnico/comercial desta solicitação.").
  - Envio automático de `originPath: window.location.pathname`.
- `src/components/admin/leads-manager.tsx`:
  - Exibir coluna/data de recebimento (`createdAt` em `America/Sao_Paulo`) e `originPath`.
  - Drawer/modal de detalhes do lead com mensagem completa, campo editável de **Anotações internas (`notes`)** salvando via `PATCH /api/admin/leads/[id]`, e botões rápidos **Responder por E-mail** (`mailto:`) / **WhatsApp**.
  - Botão **Exportar CSV** respeitando os filtros ativos.

## Segurança e Next.js 16.5
- Exportação CSV exige `leads.read` e registra auditoria.
- Nunca bloquear o visitante por erro do servidor SMTP; apenas logar falha estruturada sem expor credenciais.

## Testes e validação
- Expandir `src/modules/leads/service.test.ts` cobrindo: rejeição sem `consentAccepted`, descarte silencioso com honeypot preenchido e sanitização de fórmulas no exportador CSV.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Formulário público exige aceite LGPD, captura página de origem e ignora bots no honeypot.
- Comercial vê data/hora, edita `notes`, exporta CSV seguro/auditado e o sistema envia alerta SMTP quando configurado.


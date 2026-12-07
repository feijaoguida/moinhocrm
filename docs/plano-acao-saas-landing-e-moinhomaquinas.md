# Plano de Ação — Migração da Moinho Máquinas para `/moinhomaquinas` e Página de Venda do SaaS na Raiz (Fase 14)

> **SpecKit:** [`specs/004-saas-landing-and-moinhomaquinas-migration/`](file:///home/feijao/projetos/moinhocms/specs/004-saas-landing-and-moinhomaquinas-migration/spec.md)
> **Harness:** [`harness/tasks/phase-14-saas-landing-and-tenant-migration/`](file:///home/feijao/projetos/moinhocms/harness/tasks/phase-14-saas-landing-and-tenant-migration/14-01-migrate-moinho-to-moinhomaquinas-and-free-root.md)
> **ADR:** `ADR-022` em [`harness/docs/decisions.md`](file:///home/feijao/projetos/moinhocms/harness/docs/decisions.md)
> **Status:** Planejado (pronto para execução sequencial 14-01 → 14-05)

---

## 1. Diagnóstico do Estado Atual e Objetivo

Com a conclusão da **Fase 13**, o MoinhoCMS já possui roteamento multi-tenant híbrido (`src/proxy.ts` + `resolve-tenant.ts` + `basePath`), integração com Vercel Domains API e o portal `/backoffice`. Entretanto, o tenant inicial da **Moinho Máquinas** ainda opera amarrado à raiz da plataforma:

| Ponto Atual (Gap) | Estado Atual | Estado Alvo (Fase 14) |
|---|---|---|
| **Slug do tenant Moinho** | `slug: "moinho"` (`prisma/seed.ts`, `auth/service.ts`) | `slug: "moinhomaquinas"` (migração in-place sem perda de dados) |
| **Vínculo de domínio raiz** | `prisma/seed.ts` cadastra `localhost` e `moinhocrm.vercel.app` na tabela `Domain` do tenant | Hosts raiz da plataforma **nunca** ficam vinculados a tenants; bloqueio explícito em `createTenantDomain` e `resolveTenantByHost` |
| **Acesso ao site da Moinho** | `http://localhost:3000/` e `https://moinhocrm.vercel.app/` | `http://localhost:3000/moinhomaquinas`, `http://moinhomaquinas.localhost:3000`, `https://moinhocrm.vercel.app/moinhomaquinas` e futuro domínio próprio (`moinhomaquinas.com.br`) |
| **Raiz `/` da plataforma** | Renderiza o site da Moinho Máquinas | Renderiza a **Página de Venda do SaaS** (SSR, SEO próprio, vitrine ao vivo apontando para `/moinhomaquinas` e captação de leads comerciais) |
| **Captação de leads do SaaS** | Inexistente (tabela `Lead` exige `tenantId`) | Tabela dedicada `PlatformLead`, `POST /api/public/saas-leads` (CSRF + rate limit + honeypot + LGPD) e inbox em `/backoffice/leads` com atalho para provisionar tenant |
| **SEO na raiz (`robots.txt` / `sitemap.xml`)** | Se não houver tenant, retorna `Disallow: /` e sitemap vazio | Raiz da plataforma serve `robots.txt` e `sitemap.xml` próprios do SaaS; `/moinhomaquinas/robots.txt` e `/moinhomaquinas/sitemap.xml` servem o tenant |

---

## 2. Matriz de Rastreabilidade (Fase 14)

| Tarefa Harness | Tasks SpecKit | Escopo Principal | Arquivos-Chave Impactados |
|---|---|---|---|
| **14-01** | `T087`–`T090` | Migração segura `moinho` → `moinhomaquinas`, limpeza de domínios raiz e travas de proteção | `prisma/scripts/migrate-moinho-to-moinhomaquinas.ts`, `prisma/seed.ts`, `package.json`, `src/modules/auth/service.ts`, `src/modules/domains/service.ts` |
| **14-02** | `T091`–`T094` | Isolamento determinístico da raiz SaaS vs. tenants, redirect legado `/moinho` → `/moinhomaquinas` e SEO (`robots.txt` / `sitemap.xml` / layout) | `src/modules/tenants/resolve-tenant.ts`, `src/modules/tenants/proxy-routing.ts`, `src/proxy.ts`, `src/app/(public)/page.tsx`, `src/app/layout.tsx`, `src/app/robots.txt/route.ts`, `src/app/sitemap.xml/route.ts` |
| **14-03** | `T095`–`T098` | Página de venda do SaaS na raiz (`/`) — SSR, modular, acessível, com vitrine ao vivo (`/moinhomaquinas`), recursos reais, fluxo de onboarding, planos sob consulta e FAQ | `src/modules/saas/landing-content.ts`, `src/components/saas/*` (`saas-landing-page.tsx`, `saas-header.tsx`, `saas-hero.tsx`, `saas-features.tsx`, `saas-showcase.tsx`, `saas-how-it-works.tsx`, `saas-plans-overview.tsx`, `saas-faq.tsx`, `saas-footer.tsx`) |
| **14-04** | `T099`–`T102` | Captação de leads comerciais do SaaS (`PlatformLead`), API pública segura e gestão/conversão em `/backoffice/leads` | `prisma/schema.prisma`, `prisma/migrations/*_add_platform_leads`, `src/modules/saas/leads-service.ts`, `src/app/api/public/saas-leads/route.ts`, `src/components/saas/saas-lead-form.tsx`, `src/app/api/backoffice/leads/**`, `src/app/(backoffice)/backoffice/leads/page.tsx`, `src/components/backoffice/backoffice-shell.tsx` |
| **14-05** | `T103`–`T105` | Atualização dos testes Vitest e Playwright, nova spec E2E da landing SaaS + `/moinhomaquinas`, runbook de cutover e verificação final (`pnpm check`, `pnpm build`, `pnpm test:e2e`) | `src/modules/public/public-site.test.ts`, `e2e/catalog-and-media.spec.ts`, `e2e/leads-and-lgpd.spec.ts`, `e2e/seo-redirects.spec.ts`, `e2e/saas-landing-and-moinhomaquinas.spec.ts`, `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md`, `docs/PROGRESS.md` |

---

## 3. Detalhamento das Tarefas

### Tarefa `14-01` — Migração In-Place `moinho` → `moinhomaquinas` e Desvinculação dos Domínios Raiz
**Objetivo:** Transportar todo o conteúdo já criado (páginas, Page Builder, produtos, categorias, artigos, mídias, menus, leads, configurações e usuários) para o slug `moinhomaquinas` sem duplicar nem perder dados em ambientes já populados (Local, Homologação e Produção).

1. **Script idempotente de migração de dados (`prisma/scripts/migrate-moinho-to-moinhomaquinas.ts`):**
   - Expor script `pnpm db:migrate-moinhomaquinas` no `package.json`.
   - Localizar o tenant com `slug: "moinho"`. Se não existir `"moinhomaquinas"`, executar atualização **in-place** (`slug: "moinho"` → `"moinhomaquinas"`), preservando `id` e todas as relações no PostgreSQL.
   - Caso ambos já existam, abortar com mensagem explicativa sem apagar dados.
   - Remover da tabela `Domain` registros de hosts raiz da plataforma (`localhost`, `127.0.0.1`, `moinhocrm.vercel.app`, `moinhocrm-homolog.vercel.app` e `APP_ROOT_DOMAIN`), mantendo eventuais domínios customizados reais (`moinhomaquinas.com.br`).
   - Registrar evento em `AuditLog` (`tenant.slug_migrated`).
2. **Atualização do `prisma/seed.ts`:**
   - Reconciliar automaticamente caso o banco ainda tenha `slug: "moinho"` (renomeando para `"moinhomaquinas"` antes do `upsert`).
   - **Não** cadastrar `localhost` nem `moinhocrm.vercel.app` como `Domain` do tenant `moinhomaquinas`, pois ele passa a ser servido por path (`/moinhomaquinas`), subdomínio (`moinhomaquinas.localhost:3000` / `moinhomaquinas.<APP_ROOT_DOMAIN>`) e futuro domínio próprio.
3. **Proteção de Domínios e Preferência de Login:**
   - Em `src/modules/domains/service.ts`:
     - Bloquear em `createTenantDomain()` o cadastro de hosts pertencentes à raiz da plataforma (`isRootPlatformHost(hostname, env)` ou `*.vercel.app` / `localhost` / `127.0.0.1`), retornando `400` (`PLATFORM_ROOT_HOST_RESERVED`).
     - Ajustar `updateTenantDomain()` / `deleteTenantDomain()` para permitir a remoção do último domínio customizado de um tenant (pois na arquitetura híbrida o tenant continua acessível via `/<slug>` e subdomínio).
   - Em `src/modules/auth/service.ts`: atualizar o fallback de membership preferencial no login de `slug === "moinho"` para `slug === "moinhomaquinas"`.
4. **Testes Vitest:**
   - Cobrir bloqueio de host raiz em `createTenantDomain`, remoção do último domínio customizado e execução idempotente da lógica de migração.

---

### Tarefa `14-02` — Separação Determinística de Roteamento na Raiz, Redirect Legado e SEO
**Objetivo:** Garantir que a raiz da plataforma nunca resolva para um tenant e sirva SEO próprio do SaaS, mantendo isolamento total dos tenants.

1. **Guarda de Resolução em `src/modules/tenants/resolve-tenant.ts`:**
   - Quando `!pathSlug && isRootPlatformHost(hostname, env)`, retornar `null` imediatamente — mesmo que algum registro legado ainda exista em `Domain`, o host raiz da plataforma nunca será sequestrado por um tenant.
   - Preservar integralmente a prioridade para:
     1. Path no host raiz (`/<slug>` com header interno validado pelo `src/proxy.ts`),
     2. Domínio customizado verificado (`empresa.com.br`),
     3. Subdomínio do SaaS (`<slug>.<APP_ROOT_DOMAIN>` ou `<slug>.localhost`).
2. **Redirecionamento Legado `/moinho` → `/moinhomaquinas`:**
   - Em `src/modules/tenants/proxy-routing.ts` e `src/proxy.ts`: adicionar suporte à decisão `{ action: "redirect", destination, status: 308 }` quando um visitante no host raiz acessar `/moinho` ou `/moinho/**` e não existir tenant ativo com slug `"moinho"`, mas existir `"moinhomaquinas"`, redirecionando para `/moinhomaquinas` (preservando subcaminho e query string).
3. **Separação em `src/app/(public)/page.tsx` e `src/app/layout.tsx`:**
   - Em `src/app/(public)/page.tsx`:
     - Com `ctx` (tenant resolvido) → renderiza o site do tenant (`PublicSiteShell` + `PageSectionsRenderer`).
     - Sem `ctx` e `isRootPlatformHost` → renderiza `<SaasLandingPage />` e retorna `Metadata` comercial do SaaS em `generateMetadata()`.
     - Sem `ctx` e host externo não cadastrado → mantém fallback neutro `"Site não configurado para este domínio"`.
   - Em `src/app/layout.tsx`: substituir `metadata` hardcoded da Moinho Máquinas por metadados neutros da plataforma SaaS.
4. **SEO Técnico em `robots.txt` e `sitemap.xml`:**
   - Em `src/app/robots.txt/route.ts`: quando `!tenant && isRootPlatformHost`, retornar `robots.txt` indexável do SaaS (bloqueando `/admin`, `/backoffice`, `/api`, `/preview` e apontando `Sitemap: ${baseOrigin}/sitemap.xml`).
   - Em `src/app/sitemap.xml/route.ts`: quando `!tenant && isRootPlatformHost`, retornar `<urlset>` contendo a URL canônica da landing do SaaS (`${baseOrigin}/`).
   - Garantir que `/moinhomaquinas/robots.txt` e `/moinhomaquinas/sitemap.xml` continuem retornando exclusivamente dados do tenant `moinhomaquinas`.

---

### Tarefa `14-03` — Página de Venda do SaaS na Raiz (`/`)
**Objetivo:** Criar a página comercial do SaaS na raiz da plataforma (`localhost:3000/` e `moinhocrm.vercel.app/`) com foco em conversão B2B, clareza técnica, fidelidade absoluta às funcionalidades reais do produto e demo navegável apontando para `/moinhomaquinas`.

1. **Conteúdo e Dados Estruturados (`src/modules/saas/landing-content.ts`):**
   - Centralizar textos, recursos reais, passos de implantação, perfis de plano sob consulta e FAQ.
   - Gerar JSON-LD estritamente factual (`Organization`, `SoftwareApplication`, `FAQPage`) sem métricas, avaliações ou clientes fictícios (aderente à Constituição).
2. **Arquitetura de Componentes (`src/components/saas/`):**
   - `saas-header.tsx`: topo limpo com marca do SaaS, links de seção (`#recursos`, `#como-funciona`, `#vitrine`, `#planos`, `#faq`), botão secundário **"Acessar Painel"** (`/admin/login`) e CTA **"Solicitar Demonstração"** (`#demonstracao`).
   - `saas-hero.tsx`: headline forte voltada para empresas e indústrias B2B que precisam de site institucional + catálogo técnico + CMS visual + IA + domínio próprio sem depender de agência para cada edição; CTA principal **"Solicitar Demonstração"** + CTA secundário **"Ver Site de Demonstração (`/moinhomaquinas`)"**; painel visual resumindo as capacidades reais do CMS e a arquitetura multi-domínio.
   - `saas-features.tsx`: grade com os 6 pilares realmente entregues nas Fases 01–13:
     1. Page Builder visual com 15 blocos tipados, rascunho vs. publicado e histórico de versões;
     2. Catálogo industrial B2B sob consulta (ficha técnica, categorias hierárquicas, galeria e PDFs);
     3. Copiloto de IA editorial e SEO com revisão humana obrigatória;
     4. SEO técnico automático (JSON-LD factual, `sitemap.xml`, `robots.txt` com controle de bots de IA e redirects 301);
     5. Captação de leads com conformidade LGPD, alerta SMTP, notas internas e exportação CSV;
     6. Domínio próprio com verificação DNS guiada (Registro.br) e SSL automático na Vercel.
   - `saas-showcase.tsx`: seção dedicada destacando a **Moinho Máquinas** como ambiente real em produção, com links diretos para `/moinhomaquinas`, `/moinhomaquinas/equipamentos` e `/moinhomaquinas/projetos`, e explicação visual dos 3 modos de acesso (URL imediata `/<slug>`, subdomínio e domínio próprio).
   - `saas-how-it-works.tsx`: jornada em 3 etapas do cliente (Provisionamento → Edição no `/admin` → Publicação no domínio próprio).
   - `saas-plans-overview.tsx`: apresentação de 3 perfis de implantação (**Starter**, **Profissional**, **Enterprise**) sob consulta comercial, alinhados às capabilities reais (`planKey`, `allowCustomDomains`, IA, múltiplos usuários/RBAC), sem preços ou checkout fictícios.
   - `saas-faq.tsx`: respostas objetivas sobre domínio próprio no Registro.br, prazo de publicação, segurança multi-tenant, LGPD, SEO e autonomia editorial.
   - `saas-footer.tsx`: rodapé institucional com links rápidos (`/moinhomaquinas`, `/admin/login`, `/backoffice/login`) e canais comerciais.
3. **Qualidade Visual e Técnica:**
   - Reutilizar a tipografia (`Barlow Condensed` + `Inter`) e tokens Tailwind v4 já configurados, com contraste WCAG AA, layout responsivo mobile-first e renderização 100% SSR compatível com `cacheComponents: true`.

---

### Tarefa `14-04` — Captação de Leads Comerciais do SaaS (`PlatformLead`) e Inbox no `/backoffice`
**Objetivo:** Permitir que interessados na página de venda do SaaS solicitem demonstração/contato e que o Super Admin gerencie e converta esses leads em tenants diretamente pelo `/backoffice`, mantendo isolamento total em relação aos leads dos clientes.

1. **Banco de Dados (Prisma Migration `add_platform_leads`):**
   - Criar model `PlatformLead` (independente de `Tenant`, com campo opcional `convertedTenantId` para rastrear conversão).
2. **Backend e API Pública (`src/modules/saas/leads-service.ts` + `src/app/api/public/saas-leads/route.ts`):**
   - Validação Zod (`name`, `email`, `phone`, `company`, `segment`, `desiredPlan`, `message`, `consentAccepted: z.literal(true)`, `website` honeypot).
   - Proteções obrigatórias: `verifyCsrfOrigin`, rate limit por IP (5 req / 15 min), honeypot silencioso (`201` sem persistir) e notificação SMTP opcional ao e-mail do administrador da plataforma (degradação graciosa se SMTP não estiver configurado).
3. **Formulário na Landing (`src/components/saas/saas-lead-form.tsx`):**
   - Integrado à seção `#demonstracao` da `SaasLandingPage`, com pré-seleção opcional de plano ao clicar nos botões de `saas-plans-overview.tsx`, checkbox LGPD obrigatório e feedback claro de envio/erro.
4. **Gestão no `/backoffice` (`/backoffice/leads`):**
   - APIs `GET /api/backoffice/leads` e `PATCH /api/backoffice/leads/[id]` estritamente protegidas por `requirePlatformAdmin()` + `verifyCsrfOrigin` + `AuditLog`.
   - Nova tela `src/app/(backoffice)/backoffice/leads/page.tsx` + item **"Leads SaaS"** no `BackofficeShell`.
   - Filtro por status (`NEW`, `CONTACTED`, `QUALIFIED`, `PROPOSAL_SENT`, `WON`, `LOST`, `ARCHIVED`), edição de status/notas internas e botão **"Provisionar Tenant"** que redireciona para `/backoffice/tenants?fromLead=<id>` pré-preenchendo nome da empresa, nome e e-mail do administrador inicial.
   - Atualizar `getBackofficeOverview()` para exibir o indicador de leads comerciais do SaaS no dashboard do Super Admin.

---

### Tarefa `14-05` — Atualização de Testes (Vitest + E2E), Documentação de Cutover e Gate Final
**Objetivo:** Garantir regressão zero, validar todos os fluxos ponta a ponta e deixar o procedimento de atualização em Homologação e Produção pronto para execução segura.

1. **Atualização da Suíte Existente:**
   - `src/modules/public/public-site.test.ts`: testar resolução da `moinhomaquinas` via path/subdomínio e confirmar que raiz sem path não resolve tenant.
   - `e2e/catalog-and-media.spec.ts`: navegar em `/moinhomaquinas/equipamentos` e `/moinhomaquinas/projetos`.
   - `e2e/leads-and-lgpd.spec.ts`: enviar lead de orçamento em `/moinhomaquinas/contato`.
   - `e2e/seo-redirects.spec.ts`: validar `robots.txt` e `sitemap.xml` tanto na raiz SaaS quanto em `/moinhomaquinas`.
2. **Nova Spec E2E (`e2e/saas-landing-and-moinhomaquinas.spec.ts`):**
   - Validar `/` renderizando a landing do SaaS.
   - Validar clique para `/moinhomaquinas` abrindo o site da Moinho Máquinas com navegação preservando `/moinhomaquinas`.
   - Validar envio de lead no formulário comercial da raiz (`/`) e visualização do lead em `/backoffice/leads` pelo Super Admin.
   - Validar redirecionamento `/moinho` → `/moinhomaquinas` (308).
3. **Runbook de Cutover (Homologação e Produção):**
   - Atualizar `docs/ambientes-e-deploy-vercel.md` e `docs/operacao-producao.md` com a ordem exata do deploy:
     1. Aplicar migration Prisma (`npx prisma migrate deploy`);
     2. Rodar `pnpm db:migrate-moinhomaquinas` apontando para o Neon de Homologação e depois Produção (migrando `moinho` → `moinhomaquinas` e limpando `moinhocrm.vercel.app` da tabela `Domain`);
     3. Validar em produção:
        - `https://moinhocrm.vercel.app/` → Página de venda do SaaS;
        - `https://moinhocrm.vercel.app/moinhomaquinas` → Site completo da Moinho Máquinas;
        - `https://moinhocrm.vercel.app/moinho` → Redirect 308 para `/moinhomaquinas`;
        - `https://moinhocrm.vercel.app/admin` e `/backoffice` → Operacionais.
4. **Gate Obrigatório de Conclusão:**
   - `pnpm check` (`lint`, `typecheck`, `format:check`, `test`), `pnpm build` e `pnpm test:e2e` 100% verdes.
   - Atualização final dos arquivos do Harness, SpecKit e `docs/PROGRESS.md`.

---

## 4. Ordem de Execução Recomendada

```text
14-01 (Migração moínho → moinhomaquinas + proteção de domínios)
  └─▶ 14-02 (Separação raiz SaaS vs tenants + redirect legado + robots/sitemap)
        └─▶ 14-03 (Página de venda do SaaS na raiz /)
              └─▶ 14-04 (PlatformLead + POST /api/public/saas-leads + /backoffice/leads)
                    └─▶ 14-05 (Testes Vitest/Playwright + Runbook Cutover + Gate Final)
```

> **Regra do Harness:** executar uma tarefa por vez (`14-01` → `14-05`), validando testes e build antes de avançar para a próxima.


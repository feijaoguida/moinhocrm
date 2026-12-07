# Plano de Ação — Fase 16: Temas por Site & Plataforma, Planos, Logs de Erros e Importador de Sites

**Status:** Planejado (`specs/006-platform-themes-plans-logs-and-site-importer/`, `harness/tasks/phase-16-platform-themes-plans-logs-and-importer/`)  
**Objetivo:** Transformar o `/backoffice` (Super Admin) em um centro completo de governança visual, comercial e operacional do MoinhoCMS, eliminando edições manuais de código para novos temas, landing page do sistema, planos, diagnóstico de erros e onboarding de sites via `.zip`.

---

## 1. Diagnóstico do Estado Atual

1. **Temas:** Hoje `SiteSetting.themeKey` suporta apenas presets codificados (`industrial-default` e `aqua-clean`). O `/backoffice` e a Landing Page SaaS (`/`) não possuem um tema configurável em banco.
2. **Landing Page do SaaS (`/`):** É renderizada por `SaasLandingPage` (`src/components/saas/*`) consumindo constantes estáticas em `src/modules/saas/landing-content.ts`. Hoje **não existe tela administrativa** para alterar textos da landing page sem modificar código.
3. **Planos:** Os perfis `starter`, `professional` e `enterprise` estão fixos em `SAAS_PLANS` (`src/modules/saas/landing-content.ts`), sem CRUD no `/backoffice`.
4. **Logs de Erros:** Falhas no servidor aparecem apenas em `console.error`, sem persistência em banco, sem interface de triagem no Super Admin e sem política de reciclagem.
5. **Criação de novos sites por exemplo (`.zip`):** Ainda requer extrair assets para `public/` e escrever scripts de seed, sem importador no `/backoffice`.

---

## 2. Entregas Planejadas por Ordem de Execução

| Tarefa | Entrega | Área Principal |
|---|---|---|
| **16-01** | Schema (`PlatformSetting`, `PlatformPlan`, `SystemErrorLog`, `SiteSetting.themeTokens`), tokens visuais por site, tema global em `/backoffice/settings` aplicado ao `/backoffice` e à `/` | Temas & Plataforma |
| **16-02** | CRUD completo de planos (`/backoffice/plans`) + Editor estruturado da Landing Page SaaS (`/backoffice/landing`) + consumo dinâmico em `/` e `/backoffice/tenants` | Planos & SaaS CMS |
| **16-03** | `SystemErrorLog`, captura centralizada com redação de segredos e deduplicação, tela `/backoffice/logs`, reciclagem manual e cron `/api/internal/cron/recycle-error-logs` | Observabilidade & Logs |
| **16-04** | Importador Cenário 1: leitura segura de `.zip` (`site.json` + `assets/`), upload automático para `MediaAsset`, reescrita de URLs, Dry-Run obrigatório e execução transacional (`/backoffice/importer`) | Importador Estruturado |
| **16-05** | Importador Cenário 2: conversor assistido de `.zip` HTML/Tailwind/JS para rascunho revisável de `site.json` + guia/template/prompt integrados na UI | Importador HTML & Guia |
| **16-06** | Suíte Playwright E2E, atualização dos guias operacionais (`ambientes-e-deploy-vercel.md`, `operacao-producao.md`, `MEMORY.md`, `PROGRESS.md`) e gate completo | Testes & Release |

---

## 3. Documentos Complementares

- **Especificação completa do `.zip` (Cenários 1 e 2):** [importador-sites-especificacao.md](file:///home/feijao/projetos/moinhocms/docs/importador-sites-especificacao.md)
- **Especificação pronta para complementar o prompt da sua IA:** [prompt-ia-geracao-sites-moinhocms.md](file:///home/feijao/projetos/moinhocms/docs/prompt-ia-geracao-sites-moinhocms.md)
- **Spec Kit 006:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/spec.md), [plan.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/plan.md), [data-model.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/data-model.md), [tasks.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/tasks.md)


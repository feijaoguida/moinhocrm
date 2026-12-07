# Task 16-05 — Importador de Sites: Conversor Assistido HTML (Cenário 2) e Guia na UI

- **Fase:** Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer
- **Status:** Concluída
- **Spec:** `specs/006-platform-themes-plans-logs-and-site-importer/spec.md` (FR-05, FR-06)
- **Tasks SpecKit:** T142–T145

## Objetivo
Permitir que o Super Admin importe protótipos HTML/Tailwind/JS estáticos (Cenário 2) através de conversão assistida para um manifesto `site.json` revisável, além de disponibilizar na própria tela `/backoffice/importer` o guia oficial do `.zip`, template baixável e botão de cópia do prompt da IA.

## Entregáveis
- Módulo `src/modules/importer/html-converter.ts` realizando leitura estática segura (zero execução de HTML/JS) de arquivos `.html`, `js/tailwind-config.js` e `css/styles.css` para extrair paleta/fontes (`themeTokens`), navegação (`menus`), seções (`data-section-type` / heurística semântica) e catálogo, gerando rascunho de `site.json` + relatório de compatibilidade/pendências (com suporte opcional a refino por IA configurada).
- Endpoint `POST /api/backoffice/importer/convert-html` protegido por `requirePlatformAdmin()`.
- Interface completa `/backoffice/importer` (`BackofficeSiteImporter`) com fluxo em etapas (`Upload ZIP` → `Revisão do Manifesto / Relatório` → `Dry-Run / Prévia` → `Execução`) e aba **"Guia do ZIP & Prompt para IA"** espelhando `docs/importador-sites-especificacao.md` e `docs/prompt-ia-geracao-sites-moinhocms.md`.
- Testes Vitest validando conversão estática de um pacote HTML de exemplo para `site.json` válido.

## Critérios de Aceite
- Um `.zip` HTML/Tailwind compatível é convertido em rascunho `site.json` revisável pelo Super Admin e efetivado pelo motor do Cenário 1 após Dry-Run.
- Nenhum código JavaScript ou HTML arbitrário do `.zip` é executado ou gravado sem sanitização.
- O Super Admin consegue consultar o guia dos 2 cenários, baixar `site-template.json` e copiar o prompt da IA diretamente em `/backoffice/importer`.


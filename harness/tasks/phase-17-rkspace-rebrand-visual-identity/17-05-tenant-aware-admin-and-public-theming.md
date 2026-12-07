# Task 17-05 — Esquema de Cores Dinâmico por Tenant no `/admin` e Site Público

- **Fase:** Phase 17 — RKSpace Rebrand, Visual Identity & Tenant-Aware Theming
- **Status:** Concluída
- **Spec:** `specs/007-rkspace-rebrand-visual-identity-and-tenant-theming/spec.md` (FR-06)
- **Tasks SpecKit:** T155

## Objetivo
Garantir que o painel `/admin` de cada tenant e seu site público reflitam fielmente os tokens configurados no `SiteSetting` do respectivo tenant, mantendo compatibilidade total com `cacheComponents: true`.

## Critérios de Aceite
- `/moinhomaquinas/admin` e `/moinhomaquinas` mantêm Grafite & Laranja (`industrial-default`).
- `/jcbebedouros/admin` e `/jcbebedouros` refletem Azul Marinho & Água (`aqua-clean`).
- Qualquer tenant com `themeTokens` customizados aplica suas cores no `/admin` e no site público.


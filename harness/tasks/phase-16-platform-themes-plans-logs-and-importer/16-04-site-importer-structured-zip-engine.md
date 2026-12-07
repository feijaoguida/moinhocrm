# Task 16-04 — Importador de Sites: Engine Estruturada (Cenário 1: `site.json` + `assets/`)

- **Fase:** Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer
- **Status:** Concluída
- **Spec:** `specs/006-platform-themes-plans-logs-and-site-importer/spec.md` (FR-05)
- **Tasks SpecKit:** T138–T141

## Objetivo
Implementar no Super Admin (`/backoffice/importer`) o motor determinístico de importação de sites a partir de pacotes `.zip` estruturados (`site.json` + pasta `assets/`), garantindo segurança de upload, dry-run obrigatório e armazenamento das imagens como `MediaAsset`.

## Entregáveis
- Dependência pura JS/TS para leitura de `.zip` (`fflate`), justificada em `harness/docs/decisions.md` (ADR-026).
- Módulo `src/modules/importer/zip-security.ts` com validação de tamanho máximo, limite de entradas/descompressão (anti *zip-bomb*), bloqueio de *zip-slip* (`..`/caminhos absolutos) e allowlist estrita de arquivos.
- Schema `sitePackageManifestSchema` (v1.0) e motor `src/modules/importer/structured-importer.ts` com `previewStructuredSiteImport()` (Dry-Run) e `executeStructuredSiteImport()` (upload de `assets/` para `MediaAsset`, reescrita `assets/...` → `/api/media/<id>`, upsert de tenant/tema/menus/categorias/produtos/páginas/redirects e `AuditLog`).
- APIs `POST /api/backoffice/importer/preview` e `POST /api/backoffice/importer/execute` restritas a `requirePlatformAdmin()`.
- Testes Vitest cobrindo zip-slip, extensão proibida, magic bytes inválidos, dry-run sem gravação e importação completa end-to-end.

## Critérios de Aceite
- Um pacote `.zip` válido cria ou atualiza o tenant completo (incluindo tema, mídia no storage, catálogo e páginas publicadas) sem necessidade de deploy ou arquivos em `public/`.
- Pacotes malformados ou inseguros são rejeitados com erro explícito sem persistir dados parciais.


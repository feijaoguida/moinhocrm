# Task 11-03 — Exposição Total do Schema no Admin (Categorias, Submenus e Mídia Privada)

- **Fase:** Phase 11 — Front↔Back Parity (Onda 3)
- **Status:** Pendente
- **Spec:** `specs/002-cms-parity-production/spec.md` (FR-03)

## Entregáveis
- `ProductCategory` com `parentId`, `position`, `description`, `seoTitle`, `seoDescription` no Admin e ordenação em `/equipamentos`.
- Submenus de 2 níveis (`MenuItem.parentId`) em `menus/service.ts`, `menus-manager.tsx`, `PublicSiteShell` e `MobileNav`.
- Seletor e edição de `MediaAsset.visibility` (`PUBLIC` / `PRIVATE`) em `media-manager.tsx` e filtro `PUBLIC` em `media-picker.tsx`.


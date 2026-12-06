# Tarefa 04-01 — Schema e Catálogo de Produtos e Categorias

- **Fase:** Phase 04 — Catalog & Campaigns
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Modelar catálogo industrial, campanhas e leads no PostgreSQL e implementar CRUD tenant-scoped de categorias e equipamentos com ficha técnica estruturada.

## Implementação realizada
1. **Schema e Migration (`add_catalog_campaigns`):**
   - Enum `LeadStatus` e modelos `ProductCategory` (hierárquica com `onDelete: Restrict`), `Product` (ficha técnica em JSON validado, sem preço obrigatório), `ProductImage`, `ProductDocument`, `Banner`, `Promotion`, `ProjectCase` e `Lead`.
2. **Serviço de Produtos e Categorias (`src/modules/products/service.ts`):**
   - `listCategories`, `createCategory`, `deleteCategory` (bloqueia exclusão com `CATEGORY_IN_USE` quando houver produtos ou subcategorias vinculados).
   - `listProducts`, `createProduct`, `updateProduct`, `deleteProduct` (arquiva se publicado), `getPublishedProducts` e `getPublishedProductBySlug`.
   - Sanitização HTML da descrição (`sanitizeRichHtml`) e validação estruturada de especificações (`specificationItemSchema`).
3. **Rotas `/api/admin/categories/**` e `/api/admin/products/**`:**
   - Protegidas por RBAC (`products.read`, `products.manage`) e CSRF.

## Testes e validações executados
- `src/modules/products/service.test.ts` — passou (bloqueio de exclusão de categoria em uso, sanitização XSS, visibilidade somente para publicados e isolamento cross-tenant).


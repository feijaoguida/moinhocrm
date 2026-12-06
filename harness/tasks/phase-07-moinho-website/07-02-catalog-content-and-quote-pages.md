# Tarefa 07-02 — Catálogo, Detalhe de Equipamento, Conteúdos e Orçamento

- **Fase:** Phase 07 — Moinho Website
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar todas as rotas públicas de catálogo industrial, detalhe de equipamento, conteúdos editoriais e solicitação de orçamento conectadas ao PostgreSQL e ao endpoint `/api/public/leads`.

## Implementação realizada
1. **Formulário de Orçamento (`src/components/public/quote-request-form.tsx`):**
   - Client Component acessível enviando `POST /api/public/leads` com suporte a `productId` opcional e tratamento de loading, erro e sucesso.
2. **Catálogo (`/equipamentos` e `/equipamentos/[slug]`):**
   - Filtro por categoria, listagem somente de produtos publicados, ficha técnica estruturada, documentos PDF e `Product` + `BreadcrumbList` JSON-LD sem ofertas/preços fictícios.
3. **Conteúdos e Contato (`/conteudos`, `/conteudos/[slug]`, `/contato`):**
   - Listagem e leitura de artigos sanitizados com `Article` + `BreadcrumbList` JSON-LD e página de contato com dados do tenant e formulário integrado.


# Tarefa 09-01 — Biblioteca de Mídia Visual e `MediaPicker` Unificado

- **Fase:** Phase 09 — Usability & Backend-UI Alignment (Onda 1)
- **SpecKit:** `US-01` · `T001`–`T005`
- **Status:** Pendente
- **Dependências:** Nenhuma (fundação para `09-02`, `09-03` e `09-04`)
- **Migração Prisma:** Nenhuma
- **Pacotes NPM:** Nenhum

## Objetivo
Transformar a Biblioteca de Mídia em uma interface visual produtiva (miniaturas, filtros, upload múltiplo/drag-and-drop e edição inline de `altText`) e criar um `MediaPicker` reutilizável para eliminar o uso exclusivo de `MOINHO_IMAGE_PRESETS` e URLs digitadas no Page Builder.

## O que já existe (reutilizar)
- `src/modules/media/service.ts`: `uploadMediaAsset`, `listMediaAssets`, `getMediaAssetById`, `updateMediaAltText`, `deleteMediaAsset`.
- `src/app/api/admin/media/route.ts` (`GET`, `POST`) e `src/app/api/admin/media/[id]/route.ts` (`PATCH` de `altText`, `DELETE`).
- `src/modules/media/validation.ts`: validação por magic bytes (JPEG, PNG, WebP, PDF; SVG bloqueado).
- `src/app/api/media/[id]/route.ts`: entrega segura dos binários.

## Arquivos previstos
- `src/modules/media/service.ts`
- `src/app/api/admin/media/route.ts`
- `src/components/admin/media-picker.tsx` *(novo)*
- `src/components/admin/media-manager.tsx`
- `src/components/admin/section-visual-form.tsx`
- `src/components/admin/campaigns-manager.tsx`
- `src/modules/media/service.test.ts` *(novo)*

## Plano técnico detalhado

### 1. Backend / API
- Atualizar `listMediaAssets(tenantId, options)` em `src/modules/media/service.ts` para aceitar `{ search?: string; type?: "image" | "pdf" | "all"; limit?: number }` (limite máximo 100):
  - `type === "image"` filtra `mimeType: { startsWith: "image/" }`.
  - `type === "pdf"` filtra `mimeType: "application/pdf"`.
  - `search` filtra `OR: [{ originalFilename: { contains, mode: "insensitive" } }, { altText: { contains, mode: "insensitive" } }]`.
- Atualizar `GET /api/admin/media` para ler `search`, `type` e `limit` da query string via Zod.

### 2. UI (`MediaPicker` + `/admin/media`)
- Criar `src/components/admin/media-picker.tsx` (Client Component):
  - Props: `mode: "single" | "multiple"`, `acceptType?: "image" | "pdf" | "all"`, `selectedIds?: string[]`, `onConfirm(assets)`, `presets?: ReadonlyArray<{ label: string; url: string }>`, `onSelectPresetUrl?(url)`.
  - Modal com: barra de busca, filtro de tipo, grade com thumbnails (`/api/media/[id]` para imagens, card de documento para PDFs), seleção visual, e área de upload rápido inline via `POST /api/admin/media`.
- Refatorar `src/components/admin/media-manager.tsx`:
  - Alternância de visualização **Grade (thumbnails)** / **Lista**.
  - Zona de upload com **drag-and-drop** e seleção **múltipla** (enviando sequencialmente ou em lote controlado com progresso e relatório individual de erro).
  - Busca por nome/alt text e filtro `Todas | Imagens | PDFs`.
  - Edição inline do `altText` chamando `PATCH /api/admin/media/[id]`.
  - Botão **Copiar URL** (`/api/media/[id]`) com feedback visual.
- Atualizar `ImageField` em `src/components/admin/section-visual-form.tsx` para usar `MediaPicker` (mantendo os 9 `MOINHO_IMAGE_PRESETS` em aba secundária "Atalhos do Tema").
- Substituir o `MediaAssetPicker` local de `src/components/admin/campaigns-manager.tsx` pelo `MediaPicker` compartilhado.

## Segurança e Next.js 16.5
- Manter validação de magic bytes e `requirePermission("media.read")` / `requirePermission("media.manage")`.
- Todas as listagens devem continuar filtradas estritamente por `tenantId`.

## Testes e validação
- Criar `src/modules/media/service.test.ts` testando filtro `image` vs `pdf`, `search` e isolamento cross-tenant.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Upload múltiplo por drag-and-drop funciona com JPEG/PNG/WebP/PDF e rejeita extensões/bytes inválidos.
- Thumbnails e edição de `altText` funcionam em `/admin/media`.
- É possível selecionar uma imagem enviada no Page Builder e em Campanhas sem digitar URLs manualmente.


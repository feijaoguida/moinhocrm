# Tarefa 10-06 — Copiloto IA Legível e Contextual nos Editores

- **Fase:** Phase 10 — Editorial Governance & Productivity (Onda 2)
- **SpecKit:** `US-12` · `T046`–`T048`
- **Status:** Pendente
- **Dependências:** `09-02`, `09-03`
- **Migração Prisma:** Nenhuma
- **Pacotes NPM:** Nenhum

## Objetivo
Substituir a exibição de JSON cru em `<pre>` na tela `/admin/ai` por cartões formatados e copiáveis, e disponibilizar atalhos contextuais do Copiloto IA dentro dos editores de SEO, Equipamentos e Artigos mantendo a revisão humana obrigatória.

## O que já existe (reutilizar)
- `src/modules/ai/service.ts`: cota mensal, prompts v1.0, guardrails anti-invenção, `PENDING_REVIEW` → `ACCEPTED`/`DISCARDED`.
- `src/app/api/admin/ai/generations/**` e `src/components/admin/ai-copilot-manager.tsx`.

## Arquivos previstos
- `src/components/admin/ai-copilot-manager.tsx`
- `src/components/admin/ai-assist-button.tsx` *(novo)*
- `src/components/admin/seo-fields-panel.tsx`
- `src/components/admin/products-manager.tsx`
- `src/components/admin/articles-manager.tsx`

## Plano técnico detalhado

### 1. Saída Legível em `/admin/ai` (`ai-copilot-manager.tsx`)
- Substituir `<pre>{JSON.stringify(gen.outputData, null, 2)}</pre>` por renderizadores dedicados por `taskType`:
  - Campos rotulados (ex.: `Headline`, `Subtítulo`, `Title SEO`, `Meta Description`, `Itens de FAQ`, `Tópicos do Artigo`), cada um com botão **Copiar**.
  - Exibir comparação lado a lado (**Original** vs. **Sugestão**) quando `inputContext.originalText` existir.
  - Manter fallback discreto "Ver JSON bruto" colapsável apenas para inspeção técnica.

### 2. Atalhos Contextuais (`src/components/admin/ai-assist-button.tsx`)
- Criar componente reutilizável `AiAssistButton` (renderizado somente quando o usuário possui `ai.use`):
  - Abre modal leve pré-preenchido com `taskType`, `topic` e `confirmedFacts` vindos do formulário atual (por exemplo, em `products-manager.tsx` envia as `specifications` reais preenchidas para gerar `product_description`; em `seo-fields-panel.tsx` gera `seo_metadata`; em `articles-manager.tsx` gera `article_outline`).
  - Chama `POST /api/admin/ai/generations`, exibe os avisos (`warnings`) e campos retornados para revisão humana e permite clicar em **"Aplicar no rascunho"** (marcando a geração como `ACCEPTED` e preenchendo os inputs locais sem salvar nem publicar automaticamente).

## Segurança e Next.js 16.5
- Guardrails factuais, cota mensal e permissão `ai.use` continuam sendo aplicados exclusivamente no servidor.
- IA nunca publica nem sobrescreve banco sem que o usuário salve o formulário.

## Testes e validação
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Resultados da IA em `/admin/ai` são legíveis sem ler JSON e copiáveis por campo.
- Atalhos contextuais preenchem apenas campos de rascunho após confirmação explícita do usuário.


# Tarefa 10-02 — Refinamento de UX do Page Builder

- **Fase:** Phase 10 — Editorial Governance & Productivity (Onda 2)
- **SpecKit:** `US-08` · `T035`–`T036`
- **Status:** Pendente
- **Dependências:** `10-01`
- **Migração Prisma:** Nenhuma
- **Pacotes NPM:** Nenhum

## Objetivo
Melhorar a ergonomia e segurança operacional do editor visual em `/admin/pages/[id]`, evitando perda acidental de edições, permitindo desfazer/refazer no inspetor, simular larguras responsivas e esconder o modo JSON bruto de usuários sem perfil técnico/administrativo.

## O que já existe (reutilizar)
- `src/components/admin/page-builder-editor.tsx`: editor split-screen com inspetor visual e alternância Visual / JSON.
- `src/app/(admin)/admin/pages/[id]/page.tsx`: página server-side que verifica RBAC.

## Arquivos previstos
- `src/app/(admin)/admin/pages/[id]/page.tsx`
- `src/components/admin/page-builder-editor.tsx`

## Plano técnico detalhado

### 1. Proteção de alterações não salvas (`isDirty`)
- Comparar estado atual do inspetor (`editData`, `editVariant`, `editVisible`, `editJson`) com o snapshot da seção salva.
- Registrar `window.addEventListener("beforeunload", ...)` quando `isDirty === true`.
- Ao clicar em outro bloco da lista ou em "Fechar" com `isDirty === true`, exibir confirmação antes de descartar alterações locais.

### 2. Undo / Redo local
- Manter pilhas limitadas (ex.: até 30 estados) `historyPast` e `historyFuture` no estado do inspetor para alterações em `editData` / `editVariant` / `editVisible`.
- Botões **Desfazer** / **Refazer** no cabeçalho do inspetor e atalhos de teclado `Ctrl+Z` / `Ctrl+Shift+Z` (sem capturar quando foco está em `<input>`/`<textarea>` nativo se conflitante, ou com controle explícito de histórico).

### 3. Alternador de Viewport e Restrição de JSON
- Adicionar seletor **Desktop / Tablet (768px) / Mobile (375px)** no topo do canvas para visualizar os mini-previews em largura simulada.
- Passar `canEditRawJson={hasPermission(auth, "settings.manage")}` de `src/app/(admin)/admin/pages/[id]/page.tsx` para `PageBuilderEditor`; ocultar a aba **"JSON Avançado"** quando `canEditRawJson` for `false`.

## Segurança e Next.js 16.5
- Ocultar a aba JSON melhora a usabilidade para editores, mas a validação Zod no servidor (`validateSectionInput`) continua sendo a barreira real contra payloads inválidos.

## Testes e validação
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Usuário sem `settings.manage` não vê a aba JSON Avançado.
- Fechar/trocar de bloco com alterações pendentes solicita confirmação; Undo/Redo e viewport responsivo funcionam de forma fluida.


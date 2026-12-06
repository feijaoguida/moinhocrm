# Tarefa 09-05 — Menus `header` e `footer`, Reordenação e Seletor de Páginas

- **Fase:** Phase 09 — Usability & Backend-UI Alignment (Onda 1)
- **SpecKit:** `US-05` · `T022`–`T024`
- **Status:** Pendente
- **Dependências:** Nenhuma
- **Migração Prisma:** Nenhuma (`Menu` e `MenuItem.openInNewTab` já existem)
- **Pacotes NPM:** Nenhum

## Objetivo
Permitir administrar os menus do cabeçalho (`header`) e do rodapé (`footer`) de forma independente, com reordenação visual, controle de abertura em nova aba (`openInNewTab`) e seletor de páginas/rotas existentes sem digitar URLs à mão.

## O que já existe (reutilizar)
- `src/modules/menus/service.ts`: `listMenus`, `getMenuByKey`, `upsertMenuWithItems` (já valida `isSafeHref` e persiste `position` e `openInNewTab`).
- `src/app/api/admin/menus/route.ts`: `PUT /api/admin/menus`.
- `src/components/public/site-shell.tsx`: renderiza `menuItems` no header/mobile e um slice no footer.

## Arquivos previstos
- `src/modules/public/site-context.ts`
- `src/components/public/site-shell.tsx`
- `src/app/(admin)/admin/menus/page.tsx`
- `src/components/admin/menus-manager.tsx`

## Plano técnico detalhado

### 1. Backend / Contexto Público
- Atualizar `src/modules/public/site-context.ts` para buscar `getMenuByKey(tenant.tenantId, "header")` e `getMenuByKey(tenant.tenantId, "footer")` em paralelo, retornando `menuItems` e `footerMenuItems`.
- Atualizar `src/components/public/site-shell.tsx` (e todas as páginas que o chamam, tornando `footerMenuItems` opcional com fallback para `menuItems`) para renderizar `footerMenuItems` no rodapé respeitando `openInNewTab`.

### 2. UI (`/admin/menus`)
- Em `src/app/(admin)/admin/menus/page.tsx`: carregar também as páginas do tenant (`listPages(auth.tenantId)`) e repassar para `MenusManager` junto com as rotas fixas do site (`/`, `/equipamentos`, `/projetos`, `/conteudos`, `/contato`).
- Em `src/components/admin/menus-manager.tsx`:
  - Abas **Cabeçalho (`header`)** e **Rodapé (`footer`)**, carregando/salvando cada chave via `PUT /api/admin/menus`.
  - Botões `↑` / `↓` e drag-and-drop para reordenar itens.
  - Checkbox **Abrir em nova aba** (`openInNewTab`).
  - Seletor rápido **"Escolher página/rota"** ao lado do campo `href` (preenchendo automaticamente rótulo se vazio e caminho `/...`, ainda permitindo digitar URL externa `https://...`).

## Segurança e Next.js 16.5
- Manter validação `isSafeHref` no servidor em `upsertMenuWithItems`.
- Links externos com `openInNewTab = true` devem usar `rel="noopener noreferrer"`.

## Testes e validação
- Verificar testes existentes ou adicionar teste unitário para `upsertMenuWithItems` com chaves `header` e `footer`.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- É possível configurar menus `header` e `footer` separados, reordenar itens, escolher páginas existentes e ativar abertura em nova aba com reflexo imediato no site público.


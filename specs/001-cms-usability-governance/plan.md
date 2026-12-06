# Plano de Implementação Técnica — Usabilidade e Governança (Fases 09 e 10)

**Feature:** `001-cms-usability-governance`  
**Data:** 2026-12-05  
**Especificação:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/001-cms-usability-governance/spec.md)  
**Mapa de tarefas:** [tasks.md](file:///home/feijao/projetos/moinhocms/specs/001-cms-usability-governance/tasks.md)

---

## Constitution Check

| Princípio                       | Verificação no Plano                                                                                                                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. Multi-tenancy estrito**    | Todas as novas queries (`users`, `audit`, `usage`, `export`, `revisions`, `article-categories`) filtram por `tenantId` vindo de `AuthContext` ou `resolveTenantByHost`.                                               |
| **II. Segurança por padrão**    | Novos endpoints usam `requirePermission`, `verifyCsrfOrigin`, Zod e `AuditLog`; exportação CSV sanitiza fórmulas; cron usa `CRON_SECRET` com `timingSafeEqual`; Tiptap é validado no servidor por `sanitizeRichHtml`. |
| **III. Page Builder tipado**    | Novo bloco `articles_grid` segue `SECTION_CATALOG` com schema Zod e renderer SSR sem JSX/CSS vindo do banco; aba JSON é restrita a `settings.manage`.                                                                 |
| **IV. Catálogo B2B industrial** | Nenhuma feature de preço dinâmico, estoque ou checkout; foco em galeria `ProductImage` e fichas PDF `ProductDocument`.                                                                                                |
| **V. IA assistiva**             | Copiloto contextual abre revisão humana obrigatória e envia apenas fatos confirmados; nunca publica automaticamente.                                                                                                  |
| **VI. SSR e SEO factual**       | `SeoFieldsPanel` expõe campos já validados no SSR e `sitemap.xml`; redirects previnem ciclos indiretos e atuam também em `/equipamentos/[slug]` e `/conteudos/[slug]`.                                                |
| **VII. Stack e Next.js 16.5**   | Apenas `@tiptap/*` e `nodemailer` adicionados; 2 migrations retrocompatíveis; `<Suspense>` em novas páginas admin dinâmicas; gate `pnpm check` + `pnpm build`.                                                        |

---

## Stack, Dependências e Ambiente

- **Runtime existente preservado:** Next.js `16.5.0`, React `19.3.1`, TypeScript `5.9.3` (`strict`), Tailwind CSS `4.3.3`, Prisma `6.19.3` + PostgreSQL 16, Vitest `5.1.2`.
- **Dependências a instalar na Onda 1 (`09-02` e `09-06`):**
  - `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-underline`
  - `nodemailer`, `@types/nodemailer`
- **Novas variáveis opcionais em [src/lib/env/index.ts](file:///home/feijao/projetos/moinhocms/src/lib/env/index.ts) e `.env.example`:**
  - Onda 1 (`09-06`): `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
  - Onda 2 (`10-07`): `CRON_SECRET` (mínimo 32 caracteres quando definido)
- **Ajuste de CSP em [src/lib/security/headers.ts](file:///home/feijao/projetos/moinhocms/src/lib/security/headers.ts) (`09-04`):**
  - Permitir `https://www.googletagmanager.com` em `script-src` e domínios `googletagmanager.com` / `google-analytics.com` em `connect-src` e `img-src`, mantendo `frame-ancestors 'none'`, `base-uri 'self'` e `form-action 'self'`.

---

## Estrutura de Fases e Entregas

### Phase 09 — Usability & Backend-UI Alignment (Onda 1)

1. **09-01:** Biblioteca de Mídia Visual + `MediaPicker` unificado (`US-01`).
2. **09-02:** Editor Rich Text Tiptap + CRUD completo de Artigos/Categorias, Galeria/PDFs de Produtos e fix de `duplicatePage` (`US-02`).
3. **09-03:** Painel reutilizável `SeoFieldsPanel` + Preview SERP/Social (`US-03`).
4. **09-04:** Alinhamento Público: Home 100% editável (`articles_grid` + `dynamicData`), GA4/GTM reais, WhatsApp dinâmico e slots `home-mid`/`catalog-top`/`mobileImageId` (`US-04`).
5. **09-05:** Menus `header` e `footer` separados, reordenação, `openInNewTab` e seletor de páginas (`US-05`).
6. **09-06:** Leads operacionais (`createdAt`, `notes`, CSV sanitizado, SMTP não-bloqueante, honeypot e LGPD) (`US-06`).

### Phase 10 — Editorial Governance & Productivity (Onda 2)

7. **10-01:** Separação rascunho vs. publicado (`Page.publishedRevisionId`) + snapshot completo com seções e restauração (`US-07`).
8. **10-02:** Page Builder UX: alerta `isDirty`, Undo/Redo, seletor de viewport e JSON restrito (`US-08`).
9. **10-03:** Telas `/admin/users`, `/admin/audit`, `/admin/settings` e sidebar filtrada por RBAC (`US-09`).
10. **10-04:** Redirect 301 automático ao mudar slug publicado, prevenção de ciclos indiretos e verificação de dependências (`US-10`).
11. **10-05:** Dashboard operacional com pendências reais e atividades recentes (`US-11`).
12. **10-06:** Copiloto IA formatado com botão "Copiar" e atalhos contextuais nos editores (`US-12`).
13. **10-07:** Agendamento `SCHEDULED` na UI e endpoint cron idempotente protegido por `CRON_SECRET` (`US-13`).

---

## Riscos e Mitigações

| Risco                                                 | Impacto                                    | Mitigação                                                                           |
| ----------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------- |
| Hydration mismatch do Tiptap no React 19 / Next 16    | Quebra de render no editor                 | `immediatelyRender: false` no `useEditor` + sanitização server-side única.          |
| CSP bloqueando GA4/GTM ou abrindo brechas             | Analytics inoperante ou falha de segurança | Liberar apenas origens oficiais Google/GTM e validar IDs com regex `^G-` / `^GTM-`. |
| Quebra de páginas já publicadas após migração `10-01` | Página pública vazia                       | Fallback automático para `PageSection` enquanto `publishedRevisionId === null`.     |
| Suspensão acidental do último administrador           | Bloqueio do tenant                         | Checagem transacional em `users/service.ts` retornando HTTP `409`.                  |
| Indisponibilidade SMTP bloquear captação de orçamento | Perda de leads                             | Persistir `Lead` antes e enviar e-mail em `try/catch` isolado.                      |

# RKSpace

Plataforma SaaS multi-tenant para criação, publicação e gestão de websites empresariais, catálogos técnicos sob consulta, conteúdos, SEO técnico/descoberta por IA, leads com LGPD e copiloto editorial de IA, construída com Next.js App Router, TypeScript (`strict`), PostgreSQL e Prisma.

## Requisitos de ambiente

- Node.js `v24.14.0` (ou compatível v24+)
- `pnpm` `12.5.1` (gerenciador oficial do projeto)
- Docker / Docker Compose (para PostgreSQL local)

## Stack principal

- **Framework:** Next.js `16.5.0` (App Router + Turbopack + `cacheComponents`)
- **UI:** React `19.3.1`, React DOM `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Linguagem:** TypeScript `5.9.3` (`strict: true`)
- **Banco e ORM:** PostgreSQL 16 + Prisma `6.19.3`
- **Segurança e Validação:** Zod `4.6.7`, `jose` `6.2.19`, Argon2id nativo do Node 24, AES-256-GCM
- **Qualidade e Testes:** ESLint `10.16.0`, Prettier `3.10.2`, Vitest `5.1.2`

## Configuração e execução local

1. Copie `.env.example` para `.env` e preencha `JWT_SECRET` e `AI_ENCRYPTION_KEY` (mínimo 32 caracteres).
2. Suba o PostgreSQL, aplique migrations e execute o seed:

```bash
docker compose up -d
pnpm exec prisma migrate dev
pnpm db:seed
```

3. Inicie a aplicação:

```bash
pnpm dev
```

Credenciais iniciais de desenvolvimento (sobrescrevíveis via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`):

- E-mail: `admin@moinho.local`
- Senha: `Admin@Moinho2026!`

## Comandos

```bash
pnpm dev           # Servidor de desenvolvimento
pnpm build         # Build de produção
pnpm start         # Servidor de produção
pnpm lint          # ESLint
pnpm typecheck     # TypeScript (tsc --noEmit)
pnpm format        # Formatação com Prettier
pnpm format:check  # Verificação de formatação
pnpm test          # Testes unitários e de integração (Vitest)
pnpm check         # lint + typecheck + format:check + test
pnpm db:generate   # Gera Prisma Client
pnpm db:migrate    # Executa migrations em desenvolvimento
pnpm db:seed       # Seed idempotente inicial
```

## Rotas principais

### Site público (tenant resolvido por Host)

- `/` — Home institucional conectada ao Page Builder e produtos publicados
- `/empresa` e `/[slug]` — Páginas CMS publicadas e redirecionamentos 301/308
- `/equipamentos` e `/equipamentos/[slug]` — Catálogo industrial, ficha técnica e orçamento
- `/conteudos` e `/conteudos/[slug]` — Artigos técnicos sanitizados
- `/contato` — Canais e solicitação de orçamento (`/api/public/leads`)
- `/preview/[pageId]?token=...` — Pré-visualização segura (`noindex`, token 10m)
- `/robots.txt` e `/sitemap.xml` — Dinâmicos por tenant (`OAI-SearchBot` e `GPTBot` independentes)

### Painel Administrativo por Tenant (`/<slug>/admin`) e Backoffice SaaS (`/backoffice`)

- `/backoffice/login` e `/backoffice` — Portal do Super Admin da plataforma RKSpace (`tenants`, `leads`, `plans`, `landing`, `importer`, `logs`, `settings`)
- `/<slug>/admin/login` e `/<slug>/admin` — Autenticação JWT/HttpOnly isolada por tenant com tema próprio da empresa
- `/<slug>/admin/pages` e `/<slug>/admin/pages/[id]` — Páginas, revisões e Page Builder (blocos tipados + templates)
- `/<slug>/admin/media` — Biblioteca de mídia (JPEG, PNG, WebP, PDF; SVG bloqueado para uploads)
- `/<slug>/admin/articles` e `/<slug>/admin/menus` — Artigos editoriais e menus de navegação
- `/<slug>/admin/products`, `/<slug>/admin/campaigns`, `/<slug>/admin/leads` — Catálogo, campanhas, cases e leads
- `/<slug>/admin/seo` — Metadados globais, crawlers e redirects 301/308
- `/<slug>/admin/ai` — Copiloto editorial de IA com revisão humana obrigatória (`PENDING_REVIEW`)

## Documentação e Harness

- Regras obrigatórias: `docs/AGENTS.md`
- Especificação do produto: `docs/SPEC.md`
- Progresso das fases: `docs/PROGRESS.md`
- Memória técnica durável: `docs/MEMORY.md`
- Decisões de arquitetura (ADRs): `harness/docs/decisions.md`
- Registro de tarefas por fase: `harness/tasks/`

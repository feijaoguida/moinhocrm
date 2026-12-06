# Plano de Avaliação e Evolução do MoinhoCMS

**Data:** 05/12/2026  
**Referência analisada:** `ESPECIFICACAO_FUNCIONAL_CMS.md` (v1.0) vs. código real do repositório `moinhocms` (e [SPEC.md](file:///home/feijao/projetos/moinhocms/docs/SPEC.md))  
**Natureza do documento:** Diagnóstico funcional/UX e plano priorizado de evolução (somente documentação, sem alteração de código)

---

## Resumo Executivo e Contexto

A especificação externa (`ESPECIFICACAO_FUNCIONAL_CMS.md`) descreve um CMS genérico amplo para sites institucionais, blogs, catálogos comerciais e landing pages. Já o `moinhocms` foi concebido em [SPEC.md](file:///home/feijao/projetos/moinhocms/docs/SPEC.md) com foco claro: **CMS industrial multi-tenant-ready para presença digital e catálogo B2B consultivo (orçamento sob medida, sem e-commerce)**, atendendo inicialmente a Moinho Máquinas.

A auditoria direta do repositório mostra dois pontos centrais:

1. **Base arquitetural madura:** O sistema já conta com multi-tenancy isolado por `tenantId`, resolução por domínio/host, RBAC server-side, sessões JWT com refresh token, proteção CSRF, rate limit, sanitização HTML, storage adapter desacoplado, Page Builder tipado com 14 seções SSR, SEO técnico completo (`sitemap.xml`, `robots.txt` por tenant, JSON-LD factual, redirects) e Copiloto IA com criptografia AES-256-GCM e revisão humana obrigatória.
2. **Principal gargalo é a distância entre Backend e UI (além de fricções de uso diário):** Diversas capacidades já existem no banco ([schema.prisma](file:///home/feijao/projetos/moinhocms/prisma/schema.prisma)) e nos serviços (`src/modules/*`), mas **não estão expostas na interface administrativa** ou ainda operam de forma manual/técnica (ex.: HTML cru em textareas, imagens hardcoded no Page Builder, falta de edição/exclusão de artigos na UI, galeria/PDFs de produtos sem tela de vínculo no admin, Home pública majoritariamente hardcoded).

Portanto, a maior alavanca de usabilidade agora **não é ampliar o escopo com novos módulos complexos**, mas destravar o que o backend já suporta, eliminar fluxos técnicos na UI e alinhar exatamente o que o painel edita com o que aparece no site público.

---

## Parte 1 — O que JÁ TEMOS no Sistema (Matriz Real por Módulo)

| Área / Módulo | Status Real | O que já existe no código | Lacunas identificadas no código atual |
|---|---|---|---|
| **Multi-tenancy & Domínios** | Parcial — Backend pronto / UI ausente | `Tenant` (`timezone: America/Sao_Paulo`, `locale: pt-BR`), `Domain` com status/verificação e resolução por host em [resolve-tenant.ts](file:///home/feijao/projetos/moinhocms/src/modules/tenants/resolve-tenant.ts); todas as queries isoladas por `tenantId`. | Sem tela admin para gerenciar domínios ou dados gerais do tenant (`SiteSetting.tagline`, `socialLinks`, `themeKey` não têm UI). |
| **Auth, RBAC & Segurança** | Implementado (falta UI de gestão) | JWT + `Session` com `refreshTokenHash`, `Role`, 22 `Permission` em [permissions.ts](file:///home/feijao/projetos/moinhocms/src/modules/auth/permissions.ts), 3 papéis (`TENANT_ADMIN`, `EDITOR`, `COMMERCIAL`), checagem server-side (`hasPermission`), CSRF, rate limit, `sanitizeRichHtml`, headers/CSP e `AuditLog`. | Sem telas `/admin/users` e `/admin/audit` (mesmo existindo `users.read`, `users.manage`, `audit.read`); [admin-sidebar-nav.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/admin-sidebar-nav.tsx) exibe todos os itens sem filtrar por permissão. |
| **Dashboard** | Parcial — Básico | [admin/page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(admin)/admin/page.tsx) exibe 5 KPIs reais (Páginas/publicadas, Equipamentos, Leads, Mídias, Artigos), card de ambiente/acesso e 6 atalhos rápidos. | Não mostra pendências operacionais (leads `NEW`, equipamentos sem foto/categoria, banners ativos) nem feed de atividades recentes do `AuditLog`. |
| **Page Builder** | Implementado (com fricções de UX) | [page-builder-editor.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/page-builder-editor.tsx) com split-screen visual + inspetor, 14 blocos tipados (Zod + renderizadores SSR), 4 templates em [templates.ts](file:///home/feijao/projetos/moinhocms/src/modules/page-builder/templates.ts), drag-and-drop + setas `↑`/`↓`, duplicar/ocultar/excluir, miniaturas e preview por token (`/preview/[pageId]`). | 1) `ImageField` em [section-visual-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/section-visual-form.tsx) usa 9 imagens hardcoded (`MOINHO_IMAGE_PRESETS`) ou URL manual, sem integração com a Biblioteca de Mídia.<br>2) A Home ([page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/page.tsx)) renderiza apenas seções `hero` do Page Builder; o restante está hardcoded no JSX.<br>3) Editar blocos de página publicada altera direto a versão no ar.<br>4) `PageRevision` só grava metadados da `Page` (sem snapshot das `PageSection`) e não há UI de histórico/restauração.<br>5) Sem Undo/Redo, sem aviso de alterações não salvas, sem alternância Desktop/Tablet/Mobile e aba "JSON Avançado" aberta a todos. |
| **Gestão de Páginas** | Parcial — Básico | [pages-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/pages-manager.tsx) e [pages/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/pages/service.ts) oferecem listagem, busca, filtro por status, criação de rascunho, publicar/despublicar e duplicação. | `duplicatePage` não clona `PageSection` (duplica página vazia); sem UI para editar título, slug, resumo, SEO ou agendamento (`SCHEDULED`); agendamento sem rotina automática de publicação; alterar slug não cria redirect 301 automático. |
| **Blog / Artigos Técnicos** | Parcial — Backend pronto / UI incompleta | `Article` + `ArticleCategory` no schema; [content/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/content/service.ts) suporta criação, edição, categoria, capa (`coverImageId`), SEO e sanitização; páginas públicas `/conteudos` e `/conteudos/[slug]`. | [articles-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/articles-manager.tsx) só cria artigo e alterna `PUBLISHED`/`DRAFT` — **não tem Editar nem Excluir**, exige HTML cru em `<textarea>` e não expõe categoria, imagem de capa nem SEO. |
| **Catálogo de Equipamentos** | Parcial — Núcleo bom / lacunas de mídia e SEO | [products-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/products-manager.tsx) e [products/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/products/service.ts) cobrem CRUD de produto, categorias (com trava contra exclusão em uso), specs (`label/value/unit`), diferenciais e aplicações; `/equipamentos` e `/equipamentos/[slug]` têm galeria, breadcrumb, JSON-LD `Product` e orçamento contextualizado. | `ProductImage` e `ProductDocument` já existem no Prisma e na página pública ([equipamentos/[slug]/page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/equipamentos/[slug]/page.tsx)), mas **não possuem UI/API no admin** para vincular fotos ou PDFs; sem UI de SEO por produto; descrição em HTML cru; categorias não podem ser editadas; WhatsApp hardcoded (`5549991458820`) em [quote-request-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/public/quote-request-form.tsx) e na Home. |
| **Banners, Promoções & Cases** | Parcial — UI boa / exposição pública parcial | [campaigns-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/campaigns-manager.tsx) gerencia Cases, Banners (fixos e `floating:*`, com vigência `startsAt`/`endsAt`) e Promoções com `MediaAssetPicker` inline. | `mobileImageId` existe no schema mas não na UI de banners; no site público só `home-top` e `floating:*` aparecem (`home-mid`, `catalog-top` e `Promotion` não têm renderização pública). |
| **Biblioteca de Mídia** | Parcial — Backend sólido / UI básica | Upload validado por magic bytes (`JPEG`, `PNG`, `WebP`, `PDF`), storage desacoplado em `src/lib/storage/`, entrega via `/api/media/[id]` e `updateMediaAltText` em [media/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/media/service.ts). | [media-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/media-manager.tsx) lista em tabela simples **sem thumbnails**, sem edição de `altText` na UI, sem busca/filtro, sem upload múltiplo/drag-and-drop e exclusão não alerta sobre arquivos em uso. |
| **Menus & Navegação** | Parcial — Básico | `Menu` e `MenuItem` no banco; [menus-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/menus-manager.tsx) edita o menu `header` refletido em [site-shell.tsx](file:///home/feijao/projetos/moinhocms/src/components/public/site-shell.tsx). | Só gerencia a chave `header` (rodapé usa slice do mesmo menu); sem reordenação visual, sem checkbox para `openInNewTab` (já no schema) e sem seletor de páginas existentes. |
| **Formulários & Leads** | Parcial — Captação pronta / triagem básica | [leads/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/leads/service.ts) grava leads por host com vínculo ao produto e auditoria; [leads-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/leads-manager.tsx) filtra e altera status (`NEW`..`ARCHIVED`). | Não exibe `createdAt`, não permite editar `notes` na UI (já suportado no backend), não envia e-mail (SMTP), não exporta CSV, e o formulário público não tem honeypot nem consentimento LGPD. |
| **SEO, Indexação & AI Search** | Implementado (base técnica forte) | SSR, `generateMetadata` com canonical/OG/Twitter, `sitemap.xml` dinâmico, `robots.txt` por tenant com toggles para buscadores, `OAI-SearchBot` e `GPTBot`, JSON-LD factual em [json-ld.ts](file:///home/feijao/projetos/moinhocms/src/modules/seo/json-ld.ts), redirects 301/308 em [seo/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/seo/service.ts). | `ga4MeasurementId` e `gtmContainerId` são salvos em `SiteSetting` mas **não injetam os scripts no site público**; sem UI para SEO individual de páginas/produtos/artigos; sem contador/preview SERP; redirects atuam só em `/[slug]` e não detectam loops indiretos. |
| **Inteligência Artificial** | Parcial — Governança pronta / UX isolada | `AIProviderConfig` com chave AES-256-GCM, cota mensal, 8 tarefas com prompts versionados e guardrails anti-invenção, fila `AIGeneration` (`PENDING_REVIEW` → `ACCEPTED`/`DISCARDED`) em [ai-copilot-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/ai-copilot-manager.tsx). | Resultado exibido como JSON cru em `<pre>`, isolado em `/admin/ai`, sem formatação por campo, sem botão "Copiar" nem atalho nos editores de página/produto/artigo. |

---

## Parte 2 — O que É BOM COLOCAR para Melhorar Usabilidade (Plano Priorizado)

### Onda 1 — Alto Impacto Imediato (Destravar backend existente + remover fricções diárias)

1. **Media Picker Unificado e Biblioteca de Mídia Visual (`/admin/media`)**
   - **Problema resolvido:** Hoje a biblioteca de mídia não mostra miniaturas, o Page Builder usa 9 imagens fixas (`MOINHO_IMAGE_PRESETS`) e artigos/produtos não conseguem anexar imagens ou PDFs pela UI.
   - **O que entregar:**
     - Visualização em grade com thumbnails, busca por nome/alt text, filtro por tipo (imagem vs. PDF), edição inline de `altText` (conectada a `updateMediaAltText`), upload múltiplo/drag-and-drop e botão "Copiar URL".
     - Componente reutilizável de seleção de mídia (e upload rápido) integrado ao `ImageField` do Page Builder, capa de Artigos (`coverImageId`), galeria de Equipamentos (`ProductImage` com ordenação e imagem principal) e fichas técnicas PDF (`ProductDocument`).
   - **Impacto:** Altíssimo | **Esforço:** Médio (storage e backend de mídia já existem).

2. **Completar CRUDs Incompletos e Eliminar HTML Cru**
   - **Problema resolvido:** Usuário não técnico não consegue editar/excluir artigos pela UI, editar categorias de produtos ou escrever textos formatados sem digitar tags `<p>` manualmente.
   - **O que entregar:**
     - Edição e exclusão completas em [articles-manager.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/articles-manager.tsx), incluindo seleção de `categoryId` e `coverImageId`.
     - Edição de nome/descrição/ordem em categorias de produtos e criação/edição de categorias editoriais.
     - Corrigir `duplicatePage` em [pages/service.ts](file:///home/feijao/projetos/moinhocms/src/modules/pages/service.ts) para clonar também as `PageSection` da página de origem.
     - Adotar um editor Rich Text enxuto e sanitizado (ex.: Tiptap com negrito, itálico, listas, H2/H3 e links) para Artigos, Descrição Técnica de Produtos, Cases e bloco `rich_text`, mantendo `sanitizeRichHtml` no servidor.
   - **Impacto:** Altíssimo | **Esforço:** Médio.

3. **SEO e Configurações Editáveis por Entidade + Preview Simples**
   - **Problema resolvido:** Os campos `seoTitle`, `seoDescription`, `canonicalUrl`, `robotsIndex` e `robotsFollow` já existem no banco para `Page`, `Product`, `Article` e `ProductCategory`, mas não há onde editá-los na UI.
   - **O que entregar:**
     - Aba ou seção "Configurações & SEO" nos drawers/telas de Páginas (incluindo edição de título, slug e resumo), Equipamentos e Artigos.
     - Contador de caracteres recomendado (Title ~60, Description ~155), preview aproximado de resultado no Google e compartilhamento (WhatsApp/LinkedIn) e alertas objetivos (ex.: faltando meta description ou alt text) sem score gamificado.
   - **Impacto:** Alto | **Esforço:** Baixo a Médio.

4. **Alinhar Painel Admin com o Site Público (Zero "Configuração Falsa")**
   - **Problema resolvido:** Hoje existem configurações no admin que não têm efeito ou são sobrescritas no site público (Home parcialmente hardcoded, GA4/GTM não injetados, WhatsApp hardcoded, slots `home-mid` e `catalog-top` sem exibição).
   - **O que entregar:**
     - Tornar a Home (`/`) totalmente composta pelo Page Builder (com blocos dinâmicos ligados ao catálogo/cases/artigos), ou explicitar no editor o que é bloco fixo vs. editável.
     - Injetar os snippets de GA4 e GTM no layout público quando `ga4MeasurementId` / `gtmContainerId` estiverem preenchidos e válidos.
     - Centralizar o número de WhatsApp em `SiteSetting.contactPhone` (ou campo dedicado `whatsappNumber`), removendo o número fixo de [quote-request-form.tsx](file:///home/feijao/projetos/moinhocms/src/components/public/quote-request-form.tsx) e [page.tsx](file:///home/feijao/projetos/moinhocms/src/app/(public)/page.tsx).
     - Conectar os slots `home-mid` e `catalog-top` nas páginas públicas ou removê-los das opções do admin caso não tenham uso planejado.
   - **Impacto:** Altíssimo | **Esforço:** Médio.

5. **Menus Utilizáveis (`/admin/menus`)**
   - **Problema resolvido:** Não é possível reordenar itens do menu, marcar "Abrir em nova aba" nem escolher páginas já cadastradas sem digitar a URL à mão.
   - **O que entregar:** Setas `↑`/`↓` (ou drag-and-drop), checkbox `openInNewTab`, seletor rápido de rotas/páginas internas e abas para gerenciar `header` e `footer` de forma independente.
   - **Impacto:** Médio-Alto | **Esforço:** Baixo.

6. **Leads Operacionais de Verdade (`/admin/leads` + `/contato`)**
   - **Problema resolvido:** Comercial não vê quando o lead chegou, não registra anotações de atendimento pela UI, não recebe alerta imediato e não consegue exportar os dados.
   - **O que entregar:**
     - Exibir data/hora (`createdAt`), edição de `notes` (histórico/observações de atendimento já presente no banco), filtro por período/origem e ação rápida para abrir e-mail/WhatsApp.
     - Exportação CSV protegida por permissão e registrada em `AuditLog`.
     - Envio de notificação por e-mail (SMTP configurável) quando um novo orçamento chegar.
     - No formulário público: campo honeypot invisível anti-bot e checkbox explícito de consentimento LGPD com registro de aceite.
   - **Impacto:** Alto | **Esforço:** Baixo a Médio.

---

### Onda 2 — Segurança Editorial, Governança e Produtividade

7. **Separação Real entre Rascunho e Publicado + Histórico/Restauração de Versões**
   - **Problema resolvido:** Hoje, alterar uma seção em página `PUBLISHED` muda imediatamente o site no ar, e `PageRevision` não armazena o snapshot das seções (`PageSection`), impossibilitando rollback real.
   - **O que entregar:** Gravar o array de seções no `snapshot` de `PageRevision`, publicar explicitamente uma revisão (mantendo a versão publicada intacta enquanto a nova é editada) e disponibilizar painel de histórico com restauração de versão anterior.
   - **Impacto:** Alto (segurança editorial) | **Esforço:** Médio-Alto.

8. **Refinamento do Editor do Page Builder**
   - **Problema resolvido:** Risco de perder alterações não salvas, falta de visualização responsiva e exposição desnecessária de JSON cru para editores.
   - **O que entregar:** Aviso de alterações não salvas (`beforeunload` + badge visual), Undo/Redo local de edições, alternador Desktop/Tablet/Mobile no preview/canvas e restrição da aba "JSON Avançado" a `TENANT_ADMIN`.
   - **Impacto:** Médio-Alto | **Esforço:** Médio.

9. **Telas de Usuários/Papéis, Auditoria, Configurações Gerais e Menu por RBAC**
   - **Problema resolvido:** Permissões `users.read`, `users.manage`, `audit.read` e `settings.manage` já existem no backend, mas não possuem telas.
   - **O que entregar:**
     - `/admin/users` (convidar/ativar usuário, atribuir papel, gerenciar papéis customizados se necessário).
     - `/admin/audit` (consulta somente leitura dos logs por usuário/recurso/ação).
     - Separar "Configurações do Site" (marca, tagline, contato, WhatsApp, redes sociais, logo) de "SEO & Redirects".
     - Filtrar itens de [admin-sidebar-nav.tsx](file:///home/feijao/projetos/moinhocms/src/components/admin/admin-sidebar-nav.tsx) conforme `auth.permissions`.
   - **Impacto:** Médio-Alto | **Esforço:** Médio.

10. **Integridade de Slugs, Redirects e Mídia**
    - **Problema resolvido:** Alterar slug publicado pode gerar 404; excluir mídia ou página pode deixar referências quebradas.
    - **O que entregar:** Ao editar slug de conteúdo `PUBLISHED`, confirmar e sugerir criação automática de redirect 301; validar ciclos indiretos (`A → B → A`) em redirects; alertar onde uma mídia ou página está referenciada (produtos, artigos, banners, menus) antes de excluir.
    - **Impacto:** Médio-Alto | **Esforço:** Baixo a Médio.

11. **Dashboard com Pendências Reais e Atividades Recentes**
    - **Problema resolvido:** Dashboard atual mostra apenas totais brutos, sem orientar o usuário sobre o que precisa de atenção.
    - **O que entregar:** Blocos de pendências reais (leads `NEW` aguardando contato, equipamentos publicados sem foto ou sem categoria, artigos sem imagem de capa) e lista das últimas ações do `AuditLog`.
    - **Impacto:** Médio | **Esforço:** Baixo.

12. **Copiloto IA Amigável e Contextual**
    - **Problema resolvido:** Hoje o Copiloto exibe saída em `<pre>` JSON e exige que o usuário navegue até `/admin/ai` e copie campos manualmente.
    - **O que entregar:** Renderizar cada campo da resposta da IA em cartões legíveis com botão "Copiar", além de atalhos diretos ("Sugerir SEO com IA", "Melhorar texto com IA") nos editores de página, produto e artigo, sempre mantendo revisão humana obrigatória.
    - **Impacto:** Médio | **Esforço:** Baixo a Médio.

13. **Agendamento Funcional de Publicação (`SCHEDULED`)**
    - **Problema resolvido:** O enum `ContentStatus.SCHEDULED` e `scheduledFor` já existem no schema e no backend, mas não há campo de data/hora na UI nem job para efetivar a publicação.
    - **O que entregar:** Seletor de data/hora (`America/Sao_Paulo`) para Páginas e Artigos e rotina idempotente (cron/endpoint autenticado) que transiciona registros vencidos para `PUBLISHED` respeitando `publishedAt`.
    - **Impacto:** Médio | **Esforço:** Baixo a Médio.

---

## Parte 3 — O que NÃO É INTERESSANTE COLOCAR AGORA (Postergar / Fases Futuras)

| Funcionalidade da Especificação Externa | Por que adiar agora |
|---|---|
| **Construtor genérico de formulários (Form Builder drag-and-drop)** | O site industrial precisa de poucos formulários estáveis (contato geral e orçamento vinculado a equipamento), que já funcionam. Um form builder completo exige schema dinâmico de campos, validação dinâmica e UI complexa sem ganho proporcional imediato. |
| **Editor de Design System / Design Tokens no painel** | A identidade visual industrial da Moinho já foi consolidada em Tailwind v4 (`#241F21`, `#F58321`, `Barlow Condensed` + `Inter`). Liberar edição de paleta/tipografia/bordas no painel agora aumenta o risco de quebra visual antes mesmo de o catálogo real estar populado. |
| **Componentes globais sincronizados / desvinculados e Templates dinâmicos editáveis** | Header, Footer e páginas de produto/artigo já consomem entidades estruturadas em código controlado. Só faz sentido quando houver múltiplos tenants/sites com layouts distintos. |
| **Workflow editorial multi-etapas (`Em revisão` → `Aprovado`) e Calendário editorial** | Equipes enxutas (1–3 editores + comercial) ganham mais com rascunho/publicado + preview seguro do que com burocracia de aprovação e calendário Kanban. |
| **Mídia avançada (pastas hierárquicas, recorte/ponto focal no editor, hash dedup, pipeline WebP/AVIF multi-tamanho)** | O volume inicial de mídias é baixo e o storage atual é `local-disk`. Vale implementar ponto focal e variantes responsivas junto com a migração para Object Storage (S3/R2) + CDN. |
| **Lixeira universal com retenção automática de 30 dias** | Arquivamento (`ARCHIVED`) + confirmação/checagem de dependências já protegem contra exclusão acidental com muito menos complexidade de queries (`deletedAt` em todas as tabelas). |
| **Monitoramento de URLs 404 gravado no banco** | Gravar cada 404 no PostgreSQL gera alto volume de escrita por bots/scanners. Melhor acompanhar via Google Search Console e logs da hospedagem inicialmente. |
| **Integrações externas com OAuth/APIs pesadas (Search Console API no dashboard, GA4 API, Meta Pixel, webhooks com fila/retry, Turnstile/reCAPTCHA, publicação social automática)** | Priorizar primeiro o básico que gera resultado (injetar GA4/GTM configurados, SMTP para leads, honeypot). OAuth e filas ficam para fase SaaS/escala. |
| **Multi-idioma completo (`hreflang`, tradução de todas as entidades) e Multi-website por tenant** | A arquitetura já isola `tenantId` e `locale`; construir UI e roteamento multi-idioma agora multiplica a complexidade de slugs, menus e SEO sem demanda imediata confirmada. |
| **IA criando páginas/seções completas no Page Builder** | Melhor primeiro tornar útil a IA editorial que já existe (melhorando a exibição e integrando nos editores) antes de gerar árvores completas de blocos. |
| **Blog avançado (tags, página pública de autor, sumário automático H2/H3, RSS)** | O foco editorial atual são artigos técnicos de apoio comercial; categorias + artigos bem editáveis resolvem 90% da necessidade. |
| **Bloqueio de edição simultânea / colaboração em tempo real** | Complexidade de locks/heartbeats desnecessária para operação atual de equipe pequena. |

---

## Parte 4 — O que NÃO FAZ SENTIDO DE JEITO ALGUM (Descartar para este Produto)

| Item da Especificação | Por que NÃO faz sentido para o MoinhoCMS |
|---|---|
| **Motor de promoções com precificação dinâmica, descontos percentual/fixo, acúmulo/prioridade e countdown comercial (Seção 13)** | Equipamentos industriais sob medida são cotados por engenharia ("sob consulta", conforme capacidade, aço inox/carbono e layout da planta). Não há preço de tabela fixo para aplicar desconto percentual automático nem faz sentido criar urgência artificial com cronômetro. Campanhas devem permanecer apenas como comunicados/CTAs informativos. |
| **Variações de produto estilo varejo (matriz cor/tamanho/estoque) e E-commerce completo (carrinho, checkout, frete, pagamento, feeds Google Merchant/Meta)** | Conflita frontalmente com o modelo de negócio consultivo B2B e com os limites definidos em [SPEC.md](file:///home/feijao/projetos/moinhocms/docs/SPEC.md). Tratar máquina industrial como SKU de varejo polui o catálogo e induz fluxos incompatíveis com orçamento de fábrica. |
| **Page Builder de layout livre estilo Elementor/Webflow (aninhamento arbitrário de seções/grids, CSS/HTML customizado, cores/margens livres por bloco)** | Quebra a consistência visual industrial, dificulta o uso por pessoas não técnicas, degrada responsividade/acessibilidade e abre superfície de ataque XSS/CSS injection. O modelo atual de **seções estruturadas com variantes aprovadas** é muito superior para este produto. |
| **Geração ou edição de imagens de máquinas por IA (Seção 20.4)** | Em engenharia e indústria, fotos reais de equipamentos, solda sanitária e instalações são prova técnica. Imagens sintéticas podem inventar peças, acabamentos ou capacidades irreais e violam o princípio de veracidade factual do projeto. |
| **Pop-ups promocionais intrusivos (slot `popup` da Seção 12)** | Degradam a experiência em dispositivos móveis, prejudicam Core Web Vitals (CLS/INP) e transmitem estética de varejo agressivo incompatível com venda técnica B2B. O `FloatingBanner` discreto já atende avisos pontuais. |
| **Comentários públicos em artigos (Seção 10.4)** | Exigem moderação contínua contra spam e não geram conversão qualificada; dúvidas técnicas devem ser direcionadas ao formulário de contato/orçamento ou WhatsApp da engenharia. |
| **Pontuação gamificada de SEO e recursos experimentais vendidos como garantia de AI Search (`llms.txt`, versão Markdown paralela)** | Como a própria especificação alerta, não existe garantia de citação ou ranking. Scores numéricos induzem otimização artificial; é muito mais eficaz manter HTML semântico, JSON-LD factual, `robots.txt` claro e checklist objetivo de campos. |
| **CRM completo e automações de marketing dentro do CMS** | O papel do CMS é captar bem o lead, alertar o time comercial, permitir triagem simples (`NEW` → `WON`/`LOST`) e exportar dados — não competir com CRMs dedicados. |
| **Marketplace de plugins de terceiros e aplicativo mobile nativo** | Incompatível com a proposta de um CMS controlado, seguro, auditável e focado em operação web B2B. |

---

## Parte 5 — Síntese Executiva e Próximas Decisões

### Quadro Resumo de Direcionamento

| Categoria | Ação Recomendada |
|---|---|
| **Já temos e está sólido** | Multi-tenancy, Auth/RBAC server-side, CSRF/Sanitização/CSP, Page Builder com 14 seções SSR, Catálogo industrial público, SEO técnico + `robots.txt` AI crawlers + JSON-LD + Copiloto IA com governança. |
| **Fazer agora (Onda 1 — Usabilidade)** | Media Picker visual + galeria/PDFs de produtos; editar/excluir artigos + Rich Text; UI de SEO por entidade; Home 100% editável + GA4/GTM/WhatsApp reais; ordenação/footer em Menus; notas/data/CSV/SMTP/LGPD em Leads. |
| **Fazer em seguida (Onda 2 — Governança)** | Revisões com snapshot de seções + separar rascunho/publicado; Undo/Redo + viewport no Page Builder; telas `/admin/users` e `/admin/audit` + sidebar por RBAC; redirect 301 automático + checagem de dependências; Dashboard com pendências; Copiloto IA legível/contextual; cron de agendamento. |
| **Adiar (Fase futura)** | Form builder genérico, editor de Design Tokens, componentes globais sincronizados, workflow multi-aprovação, lixeira 30 dias, 404 tracker em banco, OAuth GA4/GSC, multi-idioma, IA gerando páginas inteiras. |
| **Descartar (Não faz sentido)** | Promoções com preço/desconto dinâmico, e-commerce/variações de varejo, Page Builder HTML/CSS livre, fotos de máquinas por IA, pop-ups agressivos, comentários no blog, CRM completo, marketplace de plugins, app nativo. |

### Decisões de Negócio/Infra a Confirmar Antes de Executar a Onda 1

1. **Notificação de Leads (SMTP):** Definir provedor de e-mail transacional (ex.: Resend, Postmark ou SMTP corporativo) e destinatário padrão dos orçamentos.
2. **Storage de Produção:** Confirmar se a Onda 1 continuará em disco local (`.storage/`) em VPS única ou se já migrará o adapter em `src/lib/storage/` para S3/Cloudflare R2.
3. **Provedor de IA:** Confirmar se o Copiloto operará com `openai_compatible` (e qual chave/modelo) ou permanecerá com `editorial_assist` na fase inicial.
4. **Home 100% CMS vs. Seções Fixas:** Confirmar com o negócio se desejam editar todos os blocos da Home pelo Page Builder ou manter a estrutura atual com alguns blocos vindos automaticamente do catálogo/cases/artigos.


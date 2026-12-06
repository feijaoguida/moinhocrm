# Especificação Funcional — Usabilidade e Governança Editorial (Ondas 1 e 2)

**Feature Branch / Série:** `001-cms-usability-governance`  
**Data:** 2026-12-05  
**Status:** Especificada e pronta para execução incremental  
**Documentos de origem:** [plano-evolucao-cms.md](file:///home/feijao/projetos/moinhocms/docs/plano-evolucao-cms.md), [plano-execucao-ondas-1-2.md](file:///home/feijao/projetos/moinhocms/docs/plano-execucao-ondas-1-2.md), [SPEC.md](file:///home/feijao/projetos/moinhocms/docs/SPEC.md)

---

## Contexto e Problema

As Fases `00` a `08` entregaram a fundação multi-tenant, autenticação JWT/RBAC, 14 seções tipadas no Page Builder, catálogo industrial, SEO técnico, Copiloto IA e o tema visual Stitch. Entretanto, uma auditoria detalhada identificou um gargalo crítico entre **Backend/Schema e Interface Administrativa**, além de fricções operacionais:

1. Recursos já modelados no Prisma e nos serviços não têm UI no painel (edição/exclusão/categoria/capa de artigos, galeria `ProductImage` e PDFs `ProductDocument`, `altText` na biblioteca de mídia, `notes` nos leads, telas `/admin/users` e `/admin/audit`, SEO por entidade).
2. Campos editoriais ainda exigem HTML cru em `<textarea>` e o Page Builder utiliza apenas 9 imagens fixas (`MOINHO_IMAGE_PRESETS`).
3. Configurações no admin não refletem integralmente no site público (Home majoritariamente hardcoded em JSX, GA4/GTM não injetados, WhatsApp hardcoded, slots `home-mid` e `catalog-top` desconectados).
4. Edições em páginas publicadas alteram diretamente a versão no ar sem revisão isolada nem restauração de seções.

---

## User Stories e Cenários de Aceite

### Onda 1 — Usabilidade e Fechamento Backend ↔ UI (Prioridade P1)

#### US-01 — Biblioteca de Mídia Visual e Seletor Unificado (P1)

Como editor de conteúdo, quero visualizar miniaturas das mídias, buscar/filtrar arquivos, editar texto alternativo e selecionar imagens diretamente no Page Builder e nos formulários, sem depender de URLs digitadas ou imagens fixas.

- **Dado** que existem imagens e PDFs enviados no tenant, **Quando** acesso `/admin/media`, **Então** visualizo grade com thumbnails, filtros por tipo (`imagem`/`pdf`), busca por nome/alt text, edição inline de `altText`, upload múltiplo por arraste e botão para copiar URL.
- **Dado** que estou editando um bloco com imagem no Page Builder ou em Campanhas, **Quando** aciono o seletor de mídia, **Então** escolho qualquer mídia do tenant ou faço upload rápido sem sair do editor.

#### US-02 — Edição Rich Text e CRUD Completo de Conteúdo e Catálogo (P1)

Como editor ou gestor de catálogo, quero editar textos formatados visualmente (sem HTML cru), editar/excluir artigos com categoria e capa, gerenciar galeria de fotos e PDFs de equipamentos e duplicar páginas mantendo seus blocos.

- **Dado** que estou em `/admin/articles`, **Quando** crio ou edito um artigo, **Então** uso um editor Rich Text sanitizado, seleciono categoria editorial e imagem de capa via `MediaPicker`, e consigo excluir artigos indesejados.
- **Dado** que estou editando um equipamento em `/admin/products`, **Quando** vinculo múltiplas fotos (`ProductImage`), defino a foto principal e anexo fichas técnicas PDF (`ProductDocument`), **Então** a galeria e os links de download aparecem na página pública `/equipamentos/[slug]`.
- **Dado** que duplico uma página em `/admin/pages`, **Quando** abro a cópia no Page Builder, **Então** todas as `PageSection` da página original foram clonadas na mesma ordem.

#### US-03 — SEO e Metadados Editáveis por Entidade com Preview (P1)

Como responsável por SEO/conteúdo, quero editar título SEO, meta description, canonical, imagem de compartilhamento e diretivas `index/follow` diretamente em páginas, equipamentos e artigos, vendo contadores de tamanho e preview aproximado.

- **Dado** que edito uma página, equipamento ou artigo, **Quando** preencho a seção SEO e salvo como `robotsIndex = false`, **Então** o HTML público reflete as meta tags configuradas e a URL é omitida do `sitemap.xml`.

#### US-04 — Alinhamento Total entre Painel e Site Público (P1)

Como administrador do site, quero que a Home (`/`) seja editável pelo Page Builder, que o número de WhatsApp e os IDs de GA4/GTM configurados no painel funcionem de verdade no site público e que os slots de banner anunciados existam nas páginas.

- **Dado** que reordeno, edito ou oculto seções da página `home` no Page Builder, **Quando** acesso `/` como visitante, **Então** a Home renderiza exatamente os blocos configurados (incluindo grades dinâmicas de produtos, categorias, cases e artigos).
- **Dado** que configuro `ga4MeasurementId` ou `gtmContainerId` e `whatsappNumber` no admin, **Quando** carrego o site público, **Então** os scripts de analytics são injetados respeitando a CSP e todos os botões de WhatsApp apontam para o número configurado.

#### US-05 — Menus `header` e `footer` com Reordenação e Seletor de Rotas (P1)

Como administrador, quero montar os menus do cabeçalho e do rodapé separadamente, escolhendo páginas internas numa lista, reordenando itens e definindo abertura em nova aba.

- **Dado** que acesso `/admin/menus`, **Quando** seleciono a aba `Rodapé (footer)`, adiciono um link interno pelo seletor de páginas, marco `Abrir em nova aba` e reordeno os itens, **Então** o rodapé público reflete exatamente essa configuração.

#### US-06 — Leads Operacionais, SMTP, CSV e LGPD/Honeypot (P1)

Como membro comercial, quero ver data/hora e histórico de notas dos leads, receber aviso por e-mail quando chegar novo orçamento e exportar leads em CSV de forma segura e auditada, enquanto o formulário público bloqueia bots simples e registra consentimento LGPD.

- **Dado** que um visitante envia o formulário de orçamento sem marcar o consentimento LGPD, **Quando** submete, **Então** o servidor rejeita com erro de validação; **Quando** preenche o campo honeypot oculto, **Então** a requisição retorna sucesso aparente sem gravar spam no banco.
- **Dado** que um lead legítimo é enviado, **Quando** o registro é salvo, **Então** o servidor dispara notificação SMTP (sem falhar a resposta ao visitante caso o SMTP esteja indisponível) e o comercial vê data/hora, edita `notes` e exporta CSV auditado em `/admin/leads`.

---

### Onda 2 — Segurança Editorial, Governança e Produtividade (Prioridade P2)

#### US-07 — Separação Rascunho vs. Publicado e Restauração de Revisões (P2)

Como editor-chefe, quero alterar blocos de uma página publicada em rascunho e pré-visualizar com segurança sem mudar o site público antes de clicar em "Publicar alterações", podendo restaurar revisões completas anteriores.

- **Dado** que uma página está `PUBLISHED`, **Quando** edito uma seção no Page Builder, **Então** `/preview/[pageId]` mostra a alteração e a página pública continua servindo a revisão publicada anterior até que um usuário com `pages.publish` publique o rascunho.

#### US-08 — UX Segura no Page Builder (P2)

Como editor, quero ser avisado antes de perder alterações não salvas, poder desfazer/refazer edições no inspetor, simular Desktop/Tablet/Mobile e não ficar exposto a edição de JSON cru sem permissão administrativa.

- **Dado** que possuo papel `EDITOR` sem `settings.manage`, **Quando** abro `/admin/pages/[id]`, **Então** não vejo a aba "JSON Avançado", recebo aviso ao sair com edições pendentes e posso usar Undo/Redo e alternador de viewport.

#### US-09 — Gestão de Usuários, Auditoria, Configurações Gerais e Sidebar RBAC (P2)

Como administrador do tenant, quero gerenciar usuários e papéis em `/admin/users`, consultar a trilha em `/admin/audit`, configurar marca/contatos/logo em `/admin/settings` e garantir que cada usuário veja na sidebar apenas os módulos que pode acessar.

- **Dado** que faço login como usuário `COMMERCIAL`, **Quando** abro o painel administrativo, **Então** a barra lateral exibe apenas Dashboard, Equipamentos e Leads, ocultando páginas, SEO, usuários e auditoria.
- **Dado** que tento suspender o único `TENANT_ADMIN` ativo do tenant, **Quando** confirmo, **Então** o servidor bloqueia a operação com HTTP `409`.

#### US-10 — Redirect 301 Automático, Prevenção de Ciclos e Dependências (P2)

Como responsável por SEO/conteúdo, quero que a troca de slug de conteúdo publicado sugira e crie redirect 301 automático, que ciclos indiretos de redirects sejam impedidos e que exclusões alertem onde mídia ou página está em uso.

- **Dado** que existem redirects `A → B` e `B → C`, **Quando** tento cadastrar `C → A`, **Então** o servidor rejeita o ciclo indireto com erro claro.
- **Dado** que tento excluir uma mídia vinculada a um produto ou seção, **Quando** solicito exclusão, **Então** o painel lista os vínculos encontrados antes de confirmar.

#### US-11 — Dashboard Operacional Real (P2)

Como gestor do site, quero ver no Dashboard pendências reais (leads novos, equipamentos sem foto/categoria, artigos sem capa, páginas com alterações não publicadas) e as últimas atividades da auditoria.

- **Dado** que existem leads com status `NEW` e produtos publicados sem imagem, **Quando** acesso `/admin`, **Então** os cartões de pendências exibem as contagens reais com links diretos para resolução.

#### US-12 — Copiloto IA Legível e Contextual (P2)

Como editor, quero ler as sugestões da IA em cartões formatados com botão "Copiar" e acionar a IA diretamente nos formulários de SEO, produtos e artigos sem copiar JSON manualmente.

- **Dado** que aciono "Sugerir SEO com IA" dentro do painel de um equipamento, **Quando** a IA retorna a proposta, **Então** reviso os campos em modal e decido aplicar no rascunho sem publicação automática.

#### US-13 — Agendamento Funcional de Publicação (P2)

Como editor, quero agendar data e hora (`America/Sao_Paulo`) para publicação de páginas e artigos e ter publicação automática idempotente no horário programado.

- **Dado** que uma página ou artigo está `SCHEDULED` com `scheduledFor <= now`, **Quando** o endpoint cron autenticado executa, **Então** o conteúdo passa a `PUBLISHED` exatamente uma vez com registro de auditoria.

---

## Requisitos Funcionais e Não Funcionais

### Requisitos Funcionais Principais

- **FR-001 a FR-005 (Mídia & CRUDs):** Filtragem de mídia por tipo/busca; edição inline de `altText`; `MediaPicker` reutilizável; editor Rich Text alinhado à allowlist server-side; CRUD completo de `Article`, `ArticleCategory`, `ProductCategory`, `ProductImage` e `ProductDocument`; clonagem de `PageSection` em `duplicatePage`.
- **FR-006 a FR-011 (SEO & Site Público):** Painel SEO reutilizável para `Page`/`Product`/`Article`; bloco `articles_grid` e renderização dinâmica de catálogo/cases/artigos no Page Builder; Home 100% composta por seções; injeção condicionada de GA4/GTM com CSP atualizada; WhatsApp dinâmico via `SiteSetting`; slots `home-mid`, `catalog-top` e `mobileImageId` funcionais.
- **FR-012 a FR-016 (Menus & Leads):** Suporte a `header` e `footer` com reordenação e `openInNewTab`; captura de `originPath`, honeypot e consentimento LGPD no lead; notificação SMTP não-bloqueante; edição de `notes`, exibição de `createdAt` e exportação CSV sanitizada/auditada.
- **FR-017 a FR-024 (Governança Onda 2):** `Page.publishedRevisionId` + `PageRevision.snapshot` com seções; publicação e restauração explícitas; `isDirty`, Undo/Redo, viewport e restrição de JSON no Page Builder; telas `/admin/users`, `/admin/audit`, `/admin/settings` + sidebar filtrada por RBAC; redirect 301 automático e detecção de ciclos indiretos; relatório de uso de mídia e página; dashboard com pendências e feed de auditoria; saída formatada + atalhos contextuais no Copiloto IA; rotina cron idempotente para `SCHEDULED`.

### Requisitos Não Funcionais

- **NFR-001:** Isolamento estrito por `tenantId` e verificação `requirePermission` em 100% das rotas novas/alteradas.
- **NFR-002:** Compatibilidade estrita com Next.js 16.5 `cacheComponents: true` (`<Suspense>` nas leituras dinâmicas) e React 19 (`immediatelyRender: false` no Tiptap).
- **NFR-003:** Zero regressão na suite existente e aprovação integral de `pnpm check` e `pnpm build` em cada tarefa.

## Fora de Escopo (Conforme Avaliação Documentada)

Itens explicitamente postergados (Form Builder genérico, editor de Design Tokens, workflow multi-aprovação, lixeira 30 dias, 404 tracker em banco, OAuth GA4/GSC, multi-idioma) ou descartados para o negócio B2B industrial (motor de preços/descontos em promoções, e-commerce/checkout, HTML/CSS livre no Page Builder, fotos de máquinas por IA, pop-ups agressivos, comentários no blog, CRM completo) permanecem conforme [plano-evolucao-cms.md](file:///home/feijao/projetos/moinhocms/docs/plano-evolucao-cms.md).

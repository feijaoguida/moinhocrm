# SPEC.md . Especificação do produto

## 1. Visão

Construir um CMS industrial multi-tenant-ready que permita criar e administrar o site institucional da Moinho Máquinas e, posteriormente, oferecer a mesma plataforma como SaaS para outras empresas.

O sistema não é apenas um construtor de páginas. É um gerenciador de presença digital com catálogo industrial, campanhas, SEO, conteúdo e IA assistiva.

## 2. Personas iniciais

- Administrador da plataforma: configura tenants, domínios, modelos disponíveis e acessos de alto privilégio.
- Administrador do cliente: gerencia a presença digital do seu tenant.
- Editor de conteúdo: cria páginas, seções, produtos e artigos.
- Comercial: acompanha leads e solicitações de orçamento.
- Visitante: navega no site, consulta soluções e envia pedidos de contato/orçamento.

Na primeira instalação, a Moinho poderá começar com poucos usuários e papéis. Não criar papéis desnecessários, mas manter RBAC extensível.

## 3. Áreas funcionais

### 3.1 Site público
- Home institucional.
- Empresa.
- Soluções.
- Fábricas e sistemas industriais.
- Catálogo de equipamentos.
- Página individual de equipamento.
- Projetos/cases.
- Conteúdos/artigos.
- Contato e solicitação de orçamento.
- Páginas institucionais criadas pelo CMS.

### 3.2 Painel administrativo
- Dashboard com resumo operacional.
- Páginas: criar, editar, duplicar, arquivar, publicar e agendar.
- Seções: adicionar, editar, reordenar, duplicar, ocultar e excluir.
- Modelos: aplicar template controlado e pré-visualizar.
- Mídia: upload, metadados, alt text, seleção e organização.
- Produtos: CRUD, categorias, galeria, ficha técnica e status.
- Banners: posição, período, CTA, imagem desktop/mobile e status.
- Promoções: campanha, período, regras de exibição e CTA. Não presumir desconto ou preço promocional quando não houver dado real.
- Projetos/cases: registro de aplicações reais.
- Conteúdos: artigos e categorias.
- Leads: origem, interesse, status e dados de contato.
- SEO: metadados, indexação, canonical, preview, sitemap e configurações de crawlers.
- IA: geração assistida de textos, descrições, títulos, metadados, FAQs e ideias de conteúdo.
- Usuários, papéis e permissões.
- Configurações do tenant: marca, contato, domínio, redes sociais, tema e identidade.
- Auditoria: ações administrativas relevantes.

### 3.3 Page Builder

O editor deverá montar páginas usando seções registradas no código. O primeiro catálogo inclui:
- Hero.
- Texto rico.
- Imagem + texto.
- Grade de diferenciais.
- Grade de produtos.
- Grade de categorias/soluções.
- Etapas de processo.
- Galeria.
- Vídeo.
- Números/indicadores.
- CTA.
- FAQ.
- Logos/clientes, somente quando existirem ativos reais.
- Projetos/cases.

Cada seção terá schema de dados versionado, variantes permitidas, validação Zod e renderer próprio. O banco não armazenará código executável.

### 3.4 Catálogo industrial

- Categorias hierárquicas quando necessário.
- Produto com nome, slug, resumo, descrição, aplicação, diferenciais, ficha técnica estruturada, imagens, documentos, SEO e status.
- Atributos técnicos não devem ser inventados pela IA.
- Produtos relacionados e categorias relacionadas.
- Solicitação de orçamento vinculada ao produto consultado.
- Não exigir preço, carrinho ou checkout na primeira versão.

### 3.5 IA assistiva

- Sugerir/revisar headline, subtítulo, descrição, texto institucional, descrição de produto, conteúdo de artigo, title SEO, meta description, alt text e perguntas frequentes.
- Receber contexto do tenant, público, objetivo, tom de voz, palavras-chave, fatos fornecidos e limites de conteúdo.
- Retornar saída estruturada validada.
- Exibir antes/depois e permitir aceitar, editar ou descartar.
- Registrar provedor/modelo, usuário, tipo de geração, data e consumo disponível.
- Nunca publicar automaticamente.
- Nunca criar especificação, certificação, cliente, capacidade, depoimento, estatística ou resultado sem fonte explícita.

## 4. Requisitos SaaS-ready

- Entidades de negócio pertencem a um `tenantId`.
- Domínio resolve tenant no servidor por host normalizado e verificado.
- Slugs e domínios têm unicidade no escopo correto.
- Membros, papéis e permissões são escopados ao tenant.
- Temas/templates são selecionados de um catálogo controlado pela aplicação.
- Nenhuma requisição pode acessar dados de outro tenant por ID, slug, busca ou ação direta.
- A primeira versão usa uma instalação e banco PostgreSQL compartilhado.
- Cobrança, onboarding self-service e isolamento físico por cliente são escopo futuro.

## 5. SEO, Google e busca por IA

- Conteúdo indexável disponível em HTML renderizado no servidor.
- Metadados por página, artigo, produto e categoria.
- Canonical, Open Graph, Twitter metadata, sitemap, robots e redirects.
- JSON-LD coerente com o conteúdo visível.
- Conteúdo factual, original, atualizado e útil, com experiência real da empresa.
- Controles independentes para OAI-SearchBot e GPTBot.
- Integrações/configurações para Search Console e Analytics.
- IA ajuda a criar e revisar; não gera páginas em massa sem valor editorial.
- Nenhuma promessa de indexação, ranking ou aparição em respostas de IA.

## 6. Qualidade e segurança

- Autenticação robusta, RBAC e autorização em cada ação.
- Isolamento multi-tenant testado.
- Validação server-side de todas as entradas.
- Histórico/auditoria de ações sensíveis.
- Controle de publicação e preview seguro.
- Proteção contra XSS, CSRF, IDOR, SQL injection, brute force, abuso de upload e vazamento cross-tenant.
- Performance, acessibilidade, responsividade e Core Web Vitals.
- Testes unitários, integração e E2E proporcionais.

## 7. Critérios gerais de aceite

- Funcionalidade completa de ponta a ponta, sem botões falsos.
- Erros apresentados de forma clara sem vazar informações internas.
- Dados isolados por tenant em todos os fluxos.
- Componentes responsivos e acessíveis por teclado.
- Estado vazio, carregamento, sucesso e erro considerados.
- Lint, typecheck, testes afetados e build aprovados.
- Documentação e `PROGRESS.md` atualizados.

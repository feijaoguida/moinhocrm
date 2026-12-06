# SEO, Google Search e descoberta por mecanismos de IA

## 1. Objetivo

Construir páginas rápidas, rastreáveis, úteis e semanticamente claras para Google Search, Bing e experiências de busca/resposta com IA. Não prometer ranking, indexação ou citação por IA.

**Princípio:** busca por IA não substitui SEO técnico e conteúdo editorial. O CMS deve produzir páginas públicas acessíveis, com conteúdo original, factual, bem organizado e atualizado.

## 2. Modelo de SEO por conteúdo

Campos por página, produto, categoria e artigo:
- `seoTitle`.
- `seoDescription`.
- `canonicalUrl` opcional, validada.
- `robotsIndex` e `robotsFollow`.
- `ogTitle`, `ogDescription`, `ogImage`.
- `twitterCard`.
- `focusTopic`/`searchIntent` como orientação editorial, não fator mágico de ranking.
- `structuredDataType` derivado do tipo de conteúdo e dados reais; evitar JSON-LD arbitrário livre.

Validações do editor:
- título e descrição únicos e específicos;
- slug estável e URL legível;
- H1 principal coerente;
- headings hierárquicos;
- links internos relevantes;
- alt text contextual;
- texto principal presente no HTML renderizado;
- conteúdo não duplicado e com valor original.

O preview de SERP é aproximado. Não mostrar limites rígidos como garantia de como o Google exibirá título ou snippet.

## 3. Renderização e metadados

- Usar `metadata`/`generateMetadata` do Next.js com `metadataBase` por domínio resolvido.
- Incluir canonical e Open Graph adequados.
- Renderizar conteúdo público relevante no servidor. Não depender de fetch client-side para expor texto principal.
- Criar `sitemap.xml` dinâmico por tenant/domínio com páginas publicadas e canônicas.
- Criar `robots.txt` dinâmico por domínio.
- Não incluir admin, preview, páginas noindex, drafts ou URLs duplicadas no sitemap.
- Implementar redirects 301/308 para mudanças de slug aprovadas.
- Criar 404/410 conforme existência e remoção real de conteúdo.
- Gerar Open Graph image com branding e conteúdo da página, quando viável.

## 4. Dados estruturados

Gerar JSON-LD server-side a partir de dados persistidos e validados:
- `Organization` para a empresa.
- `WebSite` para o site.
- `WebPage` para páginas institucionais.
- `BreadcrumbList` em páginas internas.
- `Product` para equipamentos, com nome, descrição, imagem, marca/fabricante e atributos reais disponíveis.
- `Article`/`BlogPosting` para artigos.
- `LocalBusiness` apenas quando o negócio e seus dados locais justificarem esse tipo.

Não inventar preço, `Offer`, disponibilidade, avaliação, review, GTIN, SKU ou dado técnico. Não inserir FAQ schema em massa nem esperar rich results apenas por adicionar JSON-LD. O schema deve corresponder ao conteúdo visível.

## 5. Crawlers e robots.txt

O CMS deve ter controles distintos:
- Crawling geral de buscadores públicos.
- `OAI-SearchBot`: controle de inclusão potencial nas buscas do ChatGPT.
- `GPTBot`: controle separado relacionado ao uso de conteúdo rastreado para treinamento dos modelos da OpenAI.

As opções devem ser independentes e explicadas ao administrador. O default da Moinho deve permitir crawlers de busca públicos, salvo decisão do cliente. `GPTBot` deve ser uma decisão explícita e independente.

Também verificar firewall/CDN/WAF. `robots.txt` sozinho não garante acesso se a infraestrutura bloquear crawlers. Não confiar apenas no User-Agent para validar crawlers em regras de segurança.

Admin e preview continuam protegidos por autenticação/autorização e noindex. `robots.txt` não é uma medida de segurança.

## 6. Conteúdo preparado para respostas de IA

- Informações factuais e completas sobre empresa, produtos e aplicações.
- Definições claras de termos industriais.
- Títulos e subtítulos que correspondam a perguntas reais dos clientes.
- Tabelas de especificações quando dados reais existirem.
- FAQs úteis baseadas em perguntas comerciais/técnicas reais.
- Autoria, atualização, fontes e contexto quando fizer sentido.
- Links internos para aprofundamento e páginas canônicas.
- Imagens e vídeos de qualidade, com contexto e texto alternativo.
- Conteúdo original da experiência da Moinho, não paráfrases genéricas de concorrentes.

Não fragmentar artificialmente texto em blocos para agradar IA. Não criar arquivos ou marcações especiais como requisito obrigatório de ranking. `llms.txt` não faz parte do escopo essencial.

## 7. IA geradora de conteúdo e qualidade editorial

- IA gera sugestões em estado de rascunho.
- Usuário deve revisar fatos, especificações, dados comerciais e alegações.
- Não publicar lotes de páginas praticamente iguais.
- Não criar páginas locais/segmentadas sem conteúdo e valor específicos.
- Guardar origem dos fatos e campos confirmados pelo cliente quando aplicável.
- O sistema deve mostrar alertas quando a geração estiver usando dados incompletos.

## 8. Search Console e medição

Preparar configurações para:
- Verificação de propriedade por DNS ou meta tag.
- Propriedades por domínio customizado.
- Google Analytics 4 / Google Tag Manager, mediante configuração segura.
- Acompanhamento de sitemap e status de indexação via Search Console quando integração/API e permissões forem configuradas.
- Indicadores de impressões, cliques, CTR e páginas/consultas.
- Observação das métricas disponíveis para experiências de IA no Search Console, quando apresentadas pela ferramenta.

Não implementar scraping de painéis. Não simular dados de Search Console. Não assumir que toda busca por IA será mensurável por uma API pública.

## 9. Critérios de aceite SEO

- Cada URL pública tem title, description, canonical e política de indexação coerentes.
- HTML inicial contém conteúdo principal.
- Sitemap contém apenas URLs publicadas e canônicas do tenant/domínio.
- Robots correto para o domínio ativo, com opções de crawler independentes.
- JSON-LD válido e compatível com conteúdo visível.
- Imagens têm dimensões adequadas, formato otimizado e alt text contextual.
- Páginas administrativas, drafts e preview não são indexáveis.
- Mudança de slug pode criar redirect e preservar histórico.
- Conteúdo de tenants diferentes nunca aparece no mesmo sitemap ou JSON-LD.

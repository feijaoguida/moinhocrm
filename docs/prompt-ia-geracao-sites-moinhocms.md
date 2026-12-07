# Guia de Prompt para IA — Geração de Sites Compatíveis com o MoinhoCMS

Use os blocos abaixo para **complementar o prompt da sua IA** sempre que for gerar um novo site de cliente para importar no `/backoffice/importer` do MoinhoCMS.

- Use a **Opção A** se quiser o `.zip` já pronto para importação direta (**Cenário 1 — 100% fiel**).
- Use a **Opção B** se você ainda quiser os arquivos HTML estáticos para visualizar localmente no navegador **e** também o `site.json` dentro do mesmo `.zip` para importar em 1 clique no Super Admin.

---

## Opção A — Complemento de Prompt para `.zip` Estruturado (`site.json` + `assets/`) [Recomendado]

Copie e cole o bloco abaixo no final do seu prompt:

```text
=== ESPECIFICAÇÃO OBRIGATÓRIA DE SAÍDA PARA IMPORTAÇÃO NO MOINHOCMS ===

Entregue o projeto como um arquivo .zip (ou pasta pronta para compactar) seguindo EXATAMENTE esta estrutura:

site-cliente.zip
├── site.json
└── assets/
    └── img/
        ├── hero.jpg (ou .webp / .png)
        ├── logo-claro.png (ou .svg)
        ├── logo-escuro.png (opcional)
        ├── favicon.png (opcional)
        └── ...demais imagens usadas em site.json

REGRAS ESTRITAS:
1. Todas as imagens de conteúdo (hero, segmentos, produtos, sobre) devem estar em `assets/img/` em formato `.jpg`, `.jpeg`, `.png` ou `.webp`. NÃO use `.svg` para fotos ou banners (reserve `.svg` apenas para logo/favicon se necessário).
2. Todas as referências de imagens dentro de `site.json` devem usar caminhos relativos começando por `assets/...` (ex.: `"assets/img/hero.jpg"`). NUNCA use URLs externas de placeholder (Unsplash, Picsum, etc.) nem caminhos absolutos (`/images/...`).
3. Todos os links internos (`href`) em menus, CTAs e botões devem ser relativos à raiz do site do cliente (ex.: `"/"`, `"/produtos"`, `"/segmentos"`, `"/sobre-contato"`, `"/#orcamento"`, `"/sobre-contato#orcamento"`). NUNCA use `.html` no `href` e NUNCA prefixe com o slug do tenant.
4. Dados de negócio não fornecidos no briefing (telefone, WhatsApp, e-mail, endereço completo, CNPJ, números de clientes): NUNCA invente. Use `null` em `contactEmail`, `contactPhone` e `whatsappNumber`, ou texto neutro indicando pendência de confirmação.
5. A página inicial DEVE ter `"slug": "home"` e `"status": "PUBLISHED"`.
6. O arquivo `site.json` deve seguir EXATAMENTE este contrato (`schemaVersion: "1.0"`):

{
  "schemaVersion": "1.0",
  "tenant": {
    "name": "Nome da Empresa",
    "slug": "slug-sem-espacos-minusculo",
    "locale": "pt-BR",
    "timezone": "America/Sao_Paulo",
    "planKey": "starter"
  },
  "theme": {
    "themeKey": "aqua-clean",
    "themeTokens": {
      "primary": "#0B2D6B",
      "onPrimary": "#FFFFFF",
      "primaryContainer": "#E6F4FF",
      "onPrimaryContainer": "#0B2D6B",
      "action": "#005BC0",
      "onAction": "#FFFFFF",
      "accent": "#25B8E8",
      "onAccent": "#FFFFFF",
      "surface": "#FFFFFF",
      "onSurface": "#0B2D6B",
      "surfaceAlt": "#F8FAFC",
      "outline": "#C0C7D6",
      "outlineSubtle": "#DCE2F3",
      "textSecondary": "#404754",
      "textMuted": "#585F6C",
      "whatsapp": "#15803D",
      "onWhatsapp": "#FFFFFF",
      "fontPreset": "clean-modern",
      "radiusPreset": "rounded"
    }
  },
  "siteSettings": {
    "brandName": "Nome da Marca",
    "tagline": "Tagline curta da marca.",
    "contactEmail": null,
    "contactPhone": null,
    "whatsappNumber": null,
    "address": "Cidade, UF",
    "logoPath": "assets/img/logo-claro.png",
    "darkLogoPath": "assets/img/logo-escuro.png",
    "faviconPath": "assets/img/favicon.png",
    "socialLinks": {}
  },
  "menus": {
    "header": [
      { "label": "Início", "href": "/", "openInNewTab": false },
      { "label": "Segmentos", "href": "/segmentos", "openInNewTab": false },
      { "label": "Produtos", "href": "/produtos", "openInNewTab": false },
      { "label": "Sobre", "href": "/sobre-contato", "openInNewTab": false },
      { "label": "Contato", "href": "/sobre-contato#orcamento", "openInNewTab": false }
    ],
    "footer": [
      { "label": "Segmentos", "href": "/segmentos", "openInNewTab": false },
      { "label": "Produtos", "href": "/produtos", "openInNewTab": false },
      { "label": "Sobre e Contato", "href": "/sobre-contato", "openInNewTab": false }
    ]
  },
  "categories": [
    { "name": "Categoria 1", "slug": "categoria-1", "description": "Descrição.", "position": 0 }
  ],
  "products": [
    {
      "name": "Produto ou Linha 1",
      "slug": "produto-1",
      "categorySlug": "categoria-1",
      "summary": "Resumo objetivo (máx. 500 chars).",
      "descriptionHtml": "<p>Descrição em HTML simples (&lt;p&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;strong&gt;).</p>",
      "application": "Aplicações recomendadas.",
      "highlights": ["Ponto 1", "Ponto 2"],
      "specifications": [{ "label": "Especificação", "value": "Sob consulta" }],
      "imagePaths": ["assets/img/produto-1.jpg"],
      "status": "PUBLISHED"
    }
  ],
  "pages": [
    {
      "title": "Título da Página",
      "slug": "home",
      "summary": "Resumo SEO.",
      "templateKey": "industrial-landing",
      "status": "PUBLISHED",
      "seoTitle": "Título SEO",
      "seoDescription": "Meta description SEO.",
      "sections": []
    }
  ],
  "redirects": []
}

7. Use SOMENTE estes `themeKey`: `"aqua-clean"` (layout corporativo claro) ou `"industrial-default"` (layout industrial contrastado).
8. Use SOMENTE estes `fontPreset`: `"clean-modern"`, `"industrial-condensed"`, `"editorial-sans"`, `"tech-mono"`.
9. Use SOMENTE estes `radiusPreset`: `"sharp"`, `"rounded"`, `"pill"`.
10. Cada seção em `pages[].sections` DEVE usar um dos `type` e `variant` do catálogo oficial do MoinhoCMS:
- `hero` (`"default"` | `"centered"` | `"split"`): `{ sectionId?, eyebrow?, headline, subheadline?, primaryCta?: { label, href }, secondaryCta?: { label, href }, imageUrl?, imageAlt? }`
- `metrics` (`"default"` | `"dark"`): `{ heading, showHeading?, items: [{ value, label, note?, icon? }] }`
- `segments_showcase` (`"default"` | `"grid"` | `"tabs"`): `{ sectionId?, breadcrumbLabel?, heading, subheading?, items: [{ key, label, badge?, title, summary, description?, imageUrl?, imageAlt?, icon?, ctaLabel?, segmentValue?, highlights?: [{ title, description }] }] }`
- `products_grid` (`"default"` | `"cards"` | `"interactive_catalog"`): `{ sectionId?, breadcrumbLabel?, heading, subheading?, categorySlug?, maxItems, cta?, searchPlaceholder?, emptyTitle?, emptyDescription?, specNote? }`
- `categories_grid` (`"default"`): `{ heading, subheading?, maxItems }`
- `features_grid` (`"default"` | `"compact"`): `{ sectionId?, eyebrow?, heading, subheading?, items: [{ title, description, icon? }] }`
- `image_text` (`"default"` | `"highlight"`): `{ sectionId?, eyebrow?, heading, body, imageUrl?, imageAlt?, imagePosition: "left" | "right", cta? }`
- `process_steps` (`"default"` | `"timeline"`): `{ heading, steps: [{ title, description }] }`
- `rich_text` (`"default"` | `"narrow"`): `{ heading?, bodyHtml }`
- `gallery` (`"default"` | `"masonry"`): `{ heading, items: [{ imageUrl, alt, caption? }] }`
- `cta` (`"default"` | `"accent"`): `{ heading, description?, primaryCta, secondaryCta? }`
- `faq` (`"default"`): `{ sectionId?, heading, subheading?, items: [{ question, answer }] }`
- `quote_form` (`"default"` | `"home"` | `"contact"`): `{ sectionId?, heading, description?, calloutTitle?, calloutDescription?, whatsappLabel?, submitLabel?, source?, channels?: { locationLabel?, locationText?, phoneLabel?, phoneText?, emailLabel?, emailText? } }`
- `project_cases` (`"default"`): `{ heading, subheading?, maxItems }`
- `articles_grid` (`"default"`): `{ heading, subheading?, maxItems, cta? }`
- `client_logos` (`"default"`): `{ heading, items: [{ name, logoUrl }] }`
- `video` (`"default"`): `{ heading, description?, videoUrl, posterAlt? }`

11. Ícones (`icon`) permitidos: `water_drop`, `workspace_premium`, `support_agent`, `local_shipping`, `location_on`, `school`, `church`, `business`, `home`, `verified`, `groups`, `handshake`, `public`, `chat`, `arrow_forward`, `expand_more`, `search`, `check_circle`, `call`, `mail`.
```

---

## Opção B — Complemento de Prompt para Modo Híbrido (HTML Navegável + `site.json` no mesmo `.zip`)

Use este bloco se quiser continuar recebendo o site estático HTML/Tailwind (para abrir direto no navegador) **já acompanhado do `site.json` e marcações semânticas compatíveis com o Cenário 2**:

```text
=== ESPECIFICAÇÃO HÍBRIDA MOINHOCMS (HTML ESTÁTICO + MANIFESTO DE IMPORTAÇÃO) ===

Gere um pacote .zip contendo:
1. As páginas HTML estáticas (`index.html`, `segmentos.html`, `produtos.html`, `sobre-contato.html`), `css/styles.css`, `js/tailwind-config.js`, `js/main.js` e todas as imagens em `assets/img/`.
2. OBRIGATÓRIO na raiz do .zip: um arquivo `site.json` (schemaVersion "1.0") representando 100% do conteúdo, paleta (`themeTokens`), menus, categorias, produtos, páginas e caminhos relativos `assets/img/...` no formato oficial do MoinhoCMS.

CONVENÇÕES PARA OS ARQUIVOS HTML:
- Em `js/tailwind-config.js`, defina todas as cores semânticas em `theme.extend.colors` (`primary`, `on-primary`, `primary-container`, `on-primary-container`, `action`, `on-action`, `surface`, `on-surface`, `surface-alt`, `outline`, `outline-subtle`, `text-secondary`, `text-muted`, `whatsapp`, `on-whatsapp`) em hex `#RRGGBB`.
- Em cada `<section>` do HTML, adicione os atributos `data-section-type="..."` e `data-section-variant="..."` usando exclusivamente os 17 tipos do MoinhoCMS (`hero`, `metrics`, `segments_showcase`, `products_grid`, `categories_grid`, `features_grid`, `image_text`, `process_steps`, `rich_text`, `gallery`, `cta`, `faq`, `quote_form`, `project_cases`, `articles_grid`, `client_logos`, `video`).
- Se houver catálogo em JS, inclua também os dados em JSON puro dentro de `<script id="cms-catalog-data" type="application/json">...</script>`.
- Nunca invente telefone, WhatsApp, e-mail, endereço completo ou métricas não confirmadas; deixe como `null` no `site.json` e claramente configurável no painel.
- Todas as imagens devem ser arquivos reais locais em `assets/img/` (`.jpg`, `.png` ou `.webp`).
```

---

## Checklist Rápido Antes de Subir o `.zip` em `/backoffice/importer`

- [ ] `site.json` está na raiz do `.zip` (sem pasta extra envolvendo tudo, ou o importador normaliza raiz única se necessário; prefira sempre na raiz).
- [ ] Todas as imagens referenciadas existem em `assets/img/...` com nomes exatos (atenção a maiúsculas/minúsculas).
- [ ] A Home usa `"slug": "home"` e todos os links internos começam com `/` (sem `.html`).
- [ ] Dados não confirmados pelo cliente (telefone/WhatsApp/e-mail) estão como `null` para preenchimento no `/admin/settings`.
- [ ] Nenhuma cor fora do formato `#RRGGBB` em `themeTokens`.


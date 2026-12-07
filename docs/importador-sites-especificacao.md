# Especificação Oficial do Importador de Sites (`.zip`) — MoinhoCMS

Este documento define o contrato técnico esperado pelo **Importador de Sites do Super Admin (`/backoffice/importer`)** para os **2 cenários** suportados pelo sistema. Ele serve tanto como referência de implementação da Fase 16 quanto como manual para preparar pacotes `.zip` compatíveis.

---

## Regras Gerais e Limites de Segurança (Ambos os Cenários)

- **Formato do arquivo:** `.zip` padrão (`PKZip`).
- **Tamanho máximo do `.zip`:** `50 MB`.
- **Tamanho máximo descomprimido:** `120 MB` e no máximo `500` arquivos internos (proteção anti *zip-bomb*).
- **Caminhos permitidos:** apenas caminhos relativos limpos dentro do pacote (rejeição automática de `..`, caminhos iniciando com `/`, backslashes `\` e symlinks — proteção anti *zip-slip*).
- **Arquivos bloqueados:** executáveis, `.php`, `.sh`, `.bat`, `.exe`, `.env`, arquivos ocultos de sistema (`__MACOSX/`, `.DS_Store` são ignorados com segurança).
- **Mídias de conteúdo (`assets/`):**
  - Formatos recomendados: `.jpg`, `.jpeg`, `.png`, `.webp` (validados por *magic bytes* e otimizados no upload para `MediaAsset` do tenant).
  - Logotipos/favícons vetoriais (`.svg`) são tratados exclusivamente em slots dedicados e sanitizados; para banners, fotos de hero, segmentos e produtos, use sempre `.jpg`, `.png` ou `.webp`.
- **Zero execução de código do `.zip`:** nenhum JavaScript ou HTML arbitrário do pacote é executado no servidor ou injetado sem sanitização (`sanitizeRichHtml`).

---

## Cenário 1 — Pacote Estruturado (`site.json` + `assets/`) [Recomendado]

Este é o formato nativo e determinístico do MoinhoCMS. Produz importação 100% fiel, com etapa de **Dry-Run (Prévia)** antes de gravar no banco.

### 1.1 Estrutura de Pastas Esperada no `.zip`

```text
meu-site.zip
├── site.json
└── assets/
    ├── img/
    │   ├── hero.jpg
    │   ├── sobre.jpg
    │   ├── segmento-1.jpg
    │   ├── produto-1.jpg
    │   ├── logo-claro.png        (ou .webp / .svg sanitizado)
    │   └── logo-escuro.png       (opcional)
    └── docs/
        └── catalogo.pdf          (opcional, apenas PDF válido)
```

> **Regra de caminhos:** todas as referências de imagem dentro de `site.json` devem usar caminhos relativos iniciando por `assets/...` (ex.: `"assets/img/hero.jpg"`). Durante a importação, o MoinhoCMS envia cada arquivo para o storage do tenant (`MediaAsset`) e substitui automaticamente `"assets/img/hero.jpg"` por `/api/media/<mediaAssetId>`.

### 1.2 Estrutura Completa de `site.json` (`schemaVersion: "1.0"`)

```json
{
  "schemaVersion": "1.0",
  "tenant": {
    "name": "Nome da Empresa",
    "slug": "minhaempresa",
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
    "brandName": "Nome Comercial da Marca",
    "tagline": "Frase institucional curta.",
    "contactEmail": null,
    "contactPhone": null,
    "whatsappNumber": null,
    "address": "Cidade, UF — Atendimento nacional",
    "logoPath": "assets/img/logo-claro.png",
    "darkLogoPath": "assets/img/logo-escuro.png",
    "faviconPath": "assets/img/favicon.png",
    "socialLinks": {
      "instagram": "https://instagram.com/exemplo"
    }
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
    {
      "name": "Linha Industrial",
      "slug": "linha-industrial",
      "description": "Descrição da categoria.",
      "position": 0
    }
  ],
  "products": [
    {
      "name": "Equipamento Modelo X",
      "slug": "equipamento-modelo-x",
      "categorySlug": "linha-industrial",
      "summary": "Resumo objetivo de até 500 caracteres.",
      "descriptionHtml": "<p>Descrição técnica em HTML simples.</p>",
      "application": "Aplicações recomendadas.",
      "highlights": ["Diferencial 1", "Diferencial 2"],
      "specifications": [
        { "label": "Aplicação", "value": "Sob consulta", "unit": "" }
      ],
      "imagePaths": ["assets/img/produto-1.jpg"],
      "status": "PUBLISHED"
    }
  ],
  "pages": [
    {
      "title": "Página Inicial",
      "slug": "home",
      "summary": "Meta resumo da página inicial.",
      "templateKey": "industrial-landing",
      "status": "PUBLISHED",
      "seoTitle": "Título SEO da Home",
      "seoDescription": "Descrição SEO factual da Home.",
      "sections": [
        {
          "type": "hero",
          "variant": "split",
          "isVisible": true,
          "data": {
            "sectionId": "inicio",
            "eyebrow": "Cidade/UF • Atendimento nacional",
            "headline": "Título principal do site.",
            "subheadline": "Subtítulo objetivo explicando a proposta de valor.",
            "imageUrl": "assets/img/hero.jpg",
            "imageAlt": "Descrição acessível da imagem principal",
            "primaryCta": { "label": "Solicitar orçamento", "href": "/#orcamento" },
            "secondaryCta": { "label": "Conhecer os produtos", "href": "/#produtos" }
          }
        }
      ]
    }
  ],
  "redirects": [
    { "fromPath": "/sobre", "toPath": "/sobre-contato", "statusCode": 301 }
  ]
}
```

### 1.3 Regras Importantes de `site.json`

1. **Dados comerciais não confirmados:** se telefone, WhatsApp ou e-mail oficiais ainda não foram fornecidos pelo cliente, **não invente valores fictícios**; envie `null`.
2. **`slug` da página inicial:** a Home do tenant **sempre** deve ter `"slug": "home"`.
3. **Links internos:** sempre relativos à raiz do tenant (`/produtos`, `/segmentos`, `/#orcamento`, `/sobre-contato#orcamento`). **Nunca** prefixe com `/<slug>` nem use `.html` (`produtos.html`). O MoinhoCMS aplica `basePath` automaticamente.
4. **`themeKey` base disponíveis:**
   - `"aqua-clean"`: layout claro e corporativo (branco + azul/cor primária, cabeçalho limpo, cartões arredondados, formulário integrado).
   - `"industrial-default"`: layout industrial contrastado (grafite + cor de destaque, tipografia condensada).
5. **`fontPreset` aceitos:** `"industrial-condensed"`, `"clean-modern"`, `"editorial-sans"`, `"tech-mono"`.
6. **`radiusPreset` aceitos:** `"sharp"`, `"rounded"`, `"pill"`.

### 1.4 Catálogo Oficial de Blocos (`pages[].sections`) — 17 Tipos Suportados

Cada item em `sections` deve usar exatamente um dos `type` e `variant` abaixo:

| `type` | `variant` aceitos | Campos principais de `data` |
|---|---|---|
| `hero` | `default`, `centered`, `split` | `sectionId?`, `eyebrow?`, `headline*`, `subheadline?`, `primaryCta?`, `secondaryCta?`, `imageUrl?`, `imageAlt?` |
| `metrics` | `default`, `dark` | `heading*`, `showHeading?` (`true`/`false`), `items*: [{ value*, label*, note?, icon? }]` |
| `segments_showcase` | `default`, `grid`, `tabs` | `sectionId?`, `breadcrumbLabel?`, `heading*`, `subheading?`, `items*: [{ key*, label*, badge?, title*, summary*, description?, imageUrl?, imageAlt?, icon?, ctaLabel?, segmentValue?, highlights?: [{ title*, description* }] }]` |
| `products_grid` | `default`, `cards`, `interactive_catalog` | `sectionId?`, `breadcrumbLabel?`, `heading*`, `subheading?`, `categorySlug?`, `maxItems` (`1..12`), `cta?`, `searchPlaceholder?`, `emptyTitle?`, `emptyDescription?`, `specNote?` |
| `categories_grid` | `default` | `heading*`, `subheading?`, `maxItems` (`1..12`) |
| `features_grid` | `default`, `compact` | `sectionId?`, `eyebrow?`, `heading*`, `subheading?`, `items*: [{ title*, description*, icon? }]` |
| `image_text` | `default`, `highlight` | `sectionId?`, `eyebrow?`, `heading*`, `body*`, `imageUrl?`, `imageAlt?`, `imagePosition` (`"left"` \| `"right"`), `cta?` |
| `process_steps` | `default`, `timeline` | `heading*`, `steps*: [{ title*, description* }]` |
| `rich_text` | `default`, `narrow` | `heading?`, `bodyHtml*` (sanitizado por allowlist) |
| `gallery` | `default`, `masonry` | `heading*`, `items*: [{ imageUrl*, alt*, caption? }]` |
| `video` | `default` | `heading*`, `description?`, `videoUrl*` (HTTPS), `posterAlt?` |
| `cta` | `default`, `accent` | `heading*`, `description?`, `primaryCta*`, `secondaryCta?` |
| `faq` | `default` | `sectionId?`, `heading*`, `subheading?`, `items*: [{ question*, answer* }]` |
| `client_logos` | `default` | `heading*`, `items: [{ name*, logoUrl* }]` |
| `project_cases` | `default` | `heading*`, `subheading?`, `maxItems` (`1..12`) |
| `articles_grid` | `default` | `heading*`, `subheading?`, `maxItems` (`1..12`), `cta?` |
| `quote_form` | `default`, `home`, `contact` | `sectionId?`, `heading*`, `description?`, `calloutTitle?`, `calloutDescription?`, `whatsappLabel?`, `submitLabel?`, `source?`, `channels?: { locationLabel?, locationText?, phoneLabel?, phoneText?, emailLabel?, emailText? }` |

**Nomes de ícones suportados (`icon`):** `water_drop`, `workspace_premium`, `support_agent`, `local_shipping`, `location_on`, `school`, `church`, `business`, `home`, `verified`, `groups`, `handshake`, `public`, `chat`, `arrow_forward`, `expand_more`, `search`, `check_circle`, `call`, `mail`.

---

## Cenário 2 — Pacote HTML / Tailwind / JS (Protótipo Estático)

Quando uma ferramenta externa gerar um site estático HTML (como `index.html`, `produtos.html`, `segmentos.html`, `sobre-contato.html`, `js/tailwind-config.js`, `css/styles.css`, `assets/img/*`), o importador no `/backoffice/importer` atua em **2 passos obrigatórios**:

1. **Conversão Assistida (`POST /api/backoffice/importer/convert-html`):** lê o `.zip` de forma estática (sem executar JS) e gera um **rascunho de `site.json`** + **relatório de compatibilidade**.
2. **Revisão Humana → Dry-Run → Execução:** o Super Admin revisa/ajusta o `site.json` gerado na tela e executa pelo mesmo motor do Cenário 1.

### 2.1 Estrutura de Pastas Esperada no Cenário 2

```text
meu-prototipo-html.zip
├── index.html
├── produtos.html            (opcional)
├── segmentos.html           (opcional)
├── sobre-contato.html       (opcional — ou empresa.html / contato.html)
├── css/
│   └── styles.css           (opcional)
├── js/
│   ├── tailwind-config.js   (recomendado com colors + fontFamily)
│   └── main.js              (opcional; não é executado em produção)
└── assets/
    └── img/
        ├── hero.jpg
        ├── logo-claro.png
        └── ...
```

### 2.2 Convenções que Garantem Conversão Quase 100% Automática

Para que o conversor HTML identifique cada bloco sem ambiguidade, recomenda-se:

1. **Atributos semânticos nas `<section>`:**
   - `data-section-type="<tipo-do-catalog>"` (ex.: `hero`, `metrics`, `segments_showcase`, `products_grid`, `features_grid`, `image_text`, `faq`, `quote_form`)
   - `data-section-variant="<variante>"` (ex.: `split`, `dark`, `grid`, `tabs`, `cards`, `interactive_catalog`, `home`, `contact`)
   - `id="inicio"`, `id="segmentos"`, `id="produtos"`, `id="diferenciais"`, `id="sobre"`, `id="duvidas"`, `id="orcamento"`.
2. **Cores e fontes explícitas em `js/tailwind-config.js`:**
   - Manter `theme.extend.colors` com chaves semânticas (`primary`, `on-primary`, `primary-container`, `on-primary-container`, `action`, `on-action`, `surface`, `on-surface`, `surface-alt`, `outline`, `outline-subtle`, `text-secondary`, `text-muted`, `whatsapp`, `on-whatsapp`).
3. **Catálogo estruturado em JSON (se houver catálogo dinâmico):**
   - Preferir `<script id="cms-catalog-data" type="application/json">...</script>` (em vez de JS imperativo), contendo `{ categories: [...], products: [...] }`.
4. **Proibição de inline `<script>` crítico ou manipulação obrigatória de DOM:**
   - Interações suportadas nativamente pelo MoinhoCMS: menu mobile, abas de segmentos, filtros/busca/modal do catálogo, accordion `<details>` de FAQ, formulário de orçamento integrado a leads + WhatsApp e botão flutuante WhatsApp.
   - Evitar depender de bibliotecas externas bloqueadas pela CSP padrão.

### 2.3 Modo Híbrido (O Melhor dos Dois Mundos)

Se a sua IA puder incluir **`site.json` na raiz do `.zip` junto com os arquivos HTML**, o importador detecta `site.json` imediatamente e permite importar pelo **Cenário 1 (direto, 100% fiel)**, mantendo os `.html` dentro do `.zip` apenas como referência visual para você abrir no navegador!


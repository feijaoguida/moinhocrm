# Arquitetura da aplicação

## 1. Princípios

- Monólito modular no Next.js, sem separar serviços prematuramente.
- App Router para rotas públicas, admin e Route Handlers.
- Server Components como padrão; Client Components apenas para estados/interações de interface.
- Camada de aplicação para casos de uso; domínio independente de detalhes do Next.js quando fizer sentido.
- Prisma isolado na infraestrutura/persistência.
- Validação Zod na entrada e na fronteira entre módulos.
- Autorização server-side e tenant context obrigatório.

## 2. Macroáreas

```text
Next.js
├── Public Website
│   ├── Site routing / host resolution
│   ├── Page renderer
│   ├── Product catalog
│   ├── Articles / projects
│   └── Forms / leads
├── Admin
│   ├── Dashboard
│   ├── CMS / page builder
│   ├── Media library
│   ├── Catalog / campaigns
│   ├── SEO
│   ├── AI assistant
│   └── Users / settings
├── Application modules
│   ├── tenant, auth, authorization, audit
│   ├── pages, sections, media
│   ├── products, categories, banners, promotions
│   ├── content, leads, seo
│   └── ai
└── Infrastructure
    ├── Prisma / PostgreSQL
    ├── storage adapter
    ├── AI provider adapters
    ├── email adapter (future)
    └── rate-limit adapter
```

## 3. Estrutura sugerida

```text
src/
  app/
    (public)/
    (admin)/admin/
    api/
  components/
    ui/
    shared/
  modules/
    auth/
    tenants/
    domains/
    users/
    pages/
    page-builder/
    media/
    products/
    campaigns/
    content/
    leads/
    seo/
    ai/
    audit/
  lib/
    env/
    prisma/
    security/
    http/
    observability/
  server/
    dal/
    policies/
    services/
  styles/
prisma/
  schema.prisma
  migrations/
```

A estrutura pode ser ajustada após inspeção da versão real do Next.js, mas não deve misturar consultas Prisma diretamente em componentes de interface.

## 4. Fluxo de requisição pública

1. Ler host da requisição de forma segura.
2. Normalizar hostname e resolver domínio ativo/verificado.
3. Obter tenant pelo domínio em consulta server-side.
4. Criar contexto imutável de tenant para o request.
5. Consultar somente conteúdo publicado daquele tenant.
6. Resolver tema/template permitido.
7. Renderizar HTML no servidor.
8. Gerar metadados, canonical e JSON-LD a partir do mesmo conteúdo.

Não usar `x-tenant-id` recebido do cliente como fonte de autoridade. Em desenvolvimento, permitir host padrão explicitamente configurado.

## 5. Fluxo administrativo

1. Validar cookie e assinatura JWT.
2. Validar expiração e sessão persistida/revogação.
3. Resolver membership ativo e tenant selecionado no servidor.
4. Verificar permissão específica para a ação.
5. Validar input com Zod.
6. Executar caso de uso com tenantId obtido do contexto confiável.
7. Persistir e gerar audit log conforme a criticidade.
8. Revalidar cache/rotas públicas afetadas.

Cada Server Action e Route Handler deve executar sua própria autorização. Ocultar botão no frontend não é autorização.

## 6. Templates e temas

- Template: estrutura visual/código de apresentação controlado pela aplicação.
- Theme: tokens de design, cores, fontes, estilos e variantes permitidas.
- Page: conteúdo/estrutura editorial.
- Section instance: instância de um bloco do catálogo.

Nunca armazenar e executar JavaScript, JSX, CSS global ou HTML arbitrário no banco. Um tenant pode selecionar apenas templates e variantes habilitados para ele.

## 7. Cache e publicação

- Conteúdo público publicado pode usar cache/revalidação.
- Admin, preview e dados personalizados não podem vazar para cache compartilhado.
- Revalidar página, categoria, produto, sitemap e metadados relacionados após publicação/alteração.
- Preview exige autorização e token temporário; não deve ser indexável.
- Não cachear consulta sem incluir a identidade do tenant no escopo da chave.

## 8. Integrações

Definir interfaces pequenas para storage, IA, email e rate-limit. Implementar somente os adaptadores realmente necessários para o primeiro release. Não criar uma arquitetura de plugins genérica antes de existir um segundo provedor/necessidade real.

# Banco de dados e Prisma

## 1. Princípios

- PostgreSQL como fonte de verdade.
- Prisma como ORM principal.
- Migrations versionadas e revisadas.
- `tenantId` obrigatório em toda entidade de negócio pertencente a cliente.
- Foreign keys e constraints no banco, não apenas validação de aplicação.
- Soft delete somente onde há necessidade de recuperação/histórico. Não aplicar indiscriminadamente.
- Datas persistidas em UTC; apresentação conforme timezone do tenant.

## 2. Entidades iniciais sugeridas

### Plataforma e tenancy
- `Tenant`: nome, slug, status, timezone, locale, plano futuro.
- `Domain`: hostname normalizado, tenantId, primary, verifiedAt, status.
- `User`: identidade de login global.
- `Membership`: relação User-Tenant, status e papel/contexto.
- `Role`, `Permission`, `RolePermission`, `MembershipRole` ou estrutura equivalente após modelagem.
- `Session`: hash/identificador da sessão, expiração, revogação e metadados mínimos.

### CMS
- `Page`: tenantId, title, slug, status, templateKey, SEO e publicação.
- `PageRevision`: snapshot/revisão de conteúdo.
- `PageSection`: pageId, type, schemaVersion, position, variant, data JSON validado.
- `SectionPreset`: modelos de seção reutilizáveis, caso o produto necessite.
- `Menu` e `MenuItem`: navegação do site.
- `MediaAsset`: tenantId, storageKey, URL derivada, MIME, tamanho, dimensões, altText e autoria.
- `Article`, `ArticleCategory` ou modelo editorial equivalente.

### Catálogo e campanhas
- `Product`, `ProductCategory`, `ProductImage`, `ProductDocument`.
- Ficha técnica estruturada por atributos tipados/normalizados ou JSON validado conforme o catálogo exigir.
- `Banner`: placement, desktop/mobile asset, CTA, período, estado.
- `Promotion`: título, descrição, período, regras e CTA. Não confundir promoção com preço de produto sem regra comercial real.
- `ProjectCase` para aplicações reais.
- `Lead` / `ContactSubmission`: formulário, origem, produto relacionado e status.

### Controle e IA
- `AuditLog`.
- `AIProviderConfig` ou configuração segura equivalente.
- `AIGeneration`: tipo, input de contexto permitido, resultado, provedor/modelo, autor, status de revisão e consumo.
- `Redirect`: origem, destino, código e tenantId.
- `SiteSetting`: configurações públicas do tenant, separadas de segredos.

A lista é conceitual. Antes de criar o schema, revisar relações, cardinalidade, unicidade, lifecycle e evitar tabelas que não tenham caso de uso aprovado.

## 3. Regras de isolamento

- Toda operação de negócio recebe contexto de tenant confiável.
- `findUnique({ where: { id } })` isolado não é suficiente para recursos tenant-scoped. Validar pertença ao tenant ou usar chave composta/consulta com tenantId.
- Preferir unique composto quando a regra for por tenant, por exemplo `(tenantId, slug)`.
- Não aceitar tenantId vindo do body/query para determinar autorização.
- Unicidade de hostname é global; unicidade de slug geralmente é por tenant e tipo de conteúdo.
- Testar cross-tenant em consultas por ID, slug, busca, listagem, atualização, exclusão, exportação e preview.

## 4. Consultas e performance

- Selecionar somente campos utilizados (`select`).
- Paginar listagens. Preferir cursor pagination em catálogos extensos e listas que cresçam continuamente.
- Impor limites máximos para `take` e tamanho de página.
- Evitar N+1; usar `include`/consultas planejadas ou agregação adequada.
- Criar índices compostos de acordo com filtros/ordenação reais, por exemplo `tenantId + status + publishedAt` e `tenantId + slug`.
- Evitar carregar galerias, revisões ou relações grandes em listagens administrativas.
- Fazer bulk create/update quando a operação permitir.
- Usar transação para alterações que precisam ser atômicas; nunca manter transação aberta durante chamada de IA, upload ou API externa.
- Monitorar slow queries em ambiente seguro sem registrar PII/secrets.

## 5. Integridade e exclusão

- Definir `onDelete` deliberadamente em cada relação.
- Impedir exclusão de categoria ainda utilizada sem uma estratégia (reclassificar, arquivar ou bloquear).
- Para conteúdo publicado, preferir arquivar/despublicar e preservar redirecionamento quando URL for removida.
- Slugs e domínios normalizados no servidor.
- Conteúdo JSON do Page Builder deve ter validação de schema versionada antes da gravação e antes da renderização.

## 6. Prisma

- Um Prisma Client singleton no servidor.
- Nunca importar cliente Prisma para Client Components.
- Isolar consultas em repositórios/queries por módulo.
- Não criar repositório genérico universal que esconda as operações importantes.
- Não usar `$queryRawUnsafe` com input variável.
- Migrations revisadas e testadas contra banco limpo e banco com dados de desenvolvimento.

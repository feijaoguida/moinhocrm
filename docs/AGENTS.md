# AGENTS.md . Regras obrigatórias do projeto

Este arquivo é a fonte principal de instruções para qualquer agente de desenvolvimento que trabalhe neste repositório.

## 1. Antes de qualquer alteração

1. Leia este arquivo integralmente.
2. Leia `README.md`, `SPEC.md` e `PROGRESS.md`.
3. Leia `harness/docs/decisions.md` e os documentos específicos da área que será alterada.
4. Identifique a fase e a tarefa ativa em `PROGRESS.md`.
5. Inspecione o código existente antes de propor mudanças. Não presuma que a implementação está vazia ou igual à documentação.
6. Não inicie uma tarefa que dependa de decisões ainda não registradas. Registre a decisão ou sinalize o bloqueio.

## 2. Regras de execução

- Trabalhe uma tarefa por vez. Não implemente fases futuras por antecipação.
- Preserve o escopo da tarefa. Não faça refatorações amplas sem necessidade demonstrável.
- Antes de editar, informe resumidamente o objetivo, os arquivos prováveis e os critérios de aceite que serão atendidos.
- Prefira alterações pequenas, coesas e verificáveis.
- Não deixe TODOs, mocks, botões sem ação, links vazios ou dados fictícios em funcionalidades consideradas concluídas.
- Não invente informações da Moinho Máquinas, especificações técnicas, clientes, cases, depoimentos, números ou certificações. Use conteúdo pendente claramente identificado.
- Não instale dependências sem justificar a necessidade e verificar compatibilidade com a versão atual do projeto.
- Não altere versões ou configuração de infraestrutura sem registrar a decisão.
- Não adicione serviços externos, filas, Redis, microsserviços ou MCP nesta primeira arquitetura. A aplicação inicial é Next.js + PostgreSQL + Prisma.
- Não implemente pagamentos ou cobrança SaaS nesta primeira entrega. Prepare o domínio para evolução multi-tenant sem antecipar o produto SaaS completo.

## 3. Arquitetura e qualidade

- TypeScript em modo `strict`.
- Next.js App Router. Preferir Server Components; usar Client Components somente quando houver interatividade real.
- Separar apresentação, casos de uso, domínio e persistência por módulo. Aplicar Clean Architecture de forma pragmática, sem abstrações artificiais.
- Usar Zod na validação de entradas externas e limites entre camadas.
- Usar Prisma para persistência. Não concatenar SQL com dados do usuário.
- Consultas sempre limitadas, paginadas quando aplicável e com `select` explícito quando possível.
- Toda consulta e mutação de dados de negócio deve ser limitada ao tenant resolvido no servidor.
- Não confiar em `tenantId`, `role`, `permission`, `userId` ou `ownerId` enviados pelo cliente.
- Centralizar autorização em uma camada de acesso a dados/serviços de aplicação. Proteger cada Server Action e Route Handler individualmente.
- Não armazenar JWT, refresh token ou credenciais em `localStorage` ou `sessionStorage`.
- Nunca expor segredos, tokens, chaves de IA ou variáveis privadas no bundle do cliente.
- Nunca publicar conteúdo de rascunho, agendado, privado ou de outro tenant.
- Não renderizar HTML arbitrário sem sanitização por allowlist.
- Não usar `dangerouslySetInnerHTML` com conteúdo não sanitizado.
- Não armazenar arquivos binários no PostgreSQL. Usar camada de storage desacoplada.
- Não colocar chamadas externas demoradas dentro de transações do banco.
- Criar índices para filtros, ordenações, relações e constraints de unicidade relevantes.
- Alterações de banco devem ser feitas por migrations versionadas. Nunca editar schema de produção manualmente.

## 4. Segurança obrigatória

- Senhas com Argon2id ou alternativa atual tecnicamente justificada.
- JWT assinado, curto, com `iss`, `aud`, `sub`, `sid`, `iat`, `exp` e algoritmo explicitamente permitido.
- Cookie de autenticação `HttpOnly`, `Secure` em produção, `SameSite=Lax` ou mais restritivo quando compatível e `Path=/`.
- Sessões persistidas, revogáveis e com expiração. Refresh token, quando utilizado, deve ser aleatório, rotativo e armazenado apenas como hash.
- Verificar origem/CSRF nas mutações relevantes, além das proteções do framework.
- Rate limit em login, recuperação de senha, formulários públicos e endpoints de IA.
- Auditar ações administrativas sensíveis sem armazenar segredos ou conteúdo sensível desnecessário.
- Aplicar princípio do menor privilégio e negar por padrão.
- Uploads devem validar tamanho, extensão, MIME real, tipo permitido e nome do arquivo. SVG exige sanitização ou deve ser bloqueado inicialmente.
- Não considerar `robots.txt` como mecanismo de segurança. Admin e APIs devem estar protegidos por autenticação e autorização reais.

## 5. CMS e conteúdo

- O construtor de páginas usa um catálogo controlado de seções registradas no código.
- O banco armazena tipo, versão do schema, ordem, variante e dados validados da seção. Não executar código, JSX, CSS ou scripts vindos do banco.
- Seções devem ter contratos tipados e validação no servidor.
- Páginas, produtos, artigos, banners e promoções têm estados de publicação claros.
- Alterações relevantes de conteúdo devem permitir histórico/revisão ou trilha auditável.
- Conteúdo público deve ser renderizado no servidor e estar disponível no HTML inicial sempre que possível.
- Conteúdo gerado por IA é rascunho até aprovação humana explícita. IA nunca publica automaticamente na primeira versão.

## 6. SEO e descoberta por mecanismos de IA

- SEO é requisito do modelo de conteúdo e do renderizador, não apenas uma tela administrativa.
- Toda página pública indexável deve ter URL estável, title, description, canonical coerente e um H1 principal.
- Gerar sitemap dinâmico apenas com URLs públicas, publicadas e canônicas.
- Gerar robots.txt por tenant/domínio com regras explícitas para admin, preview e crawlers.
- Gerar metadados com as APIs oficiais do Next.js.
- Dados estruturados JSON-LD devem refletir somente dados reais e visíveis na página.
- Priorizar Organization, WebSite, WebPage, BreadcrumbList, Product e Article quando aplicáveis. Não inventar Offer, preço, avaliação ou disponibilidade.
- Permitir configuração separada para OAI-SearchBot e GPTBot. Não confundir rastreamento para busca com rastreamento para treinamento.
- Não criar conteúdo em massa, doorway pages, páginas quase duplicadas ou textos genéricos somente para manipular ranking.
- Não prometer posicionamento no Google ou em mecanismos de IA.

## 7. Testes e validação

- Cada tarefa deve incluir testes proporcionais ao risco e ao escopo.
- Cobrir principalmente autorização, isolamento entre tenants, publicação, domínio, validação de schema e conteúdo SEO.
- Executar lint, typecheck, testes afetados e build antes de marcar tarefa como concluída.
- Não afirmar que testes passaram sem executá-los.
- Corrigir erros introduzidos pela tarefa antes de concluir.

## 8. Atualização do harness

Ao concluir uma tarefa:

1. Atualize seu arquivo de tarefa com status, implementação e testes executados.
2. Atualize `PROGRESS.md` com concluído, em andamento, próximo e bloqueios.
3. Atualize `MEMORY.md` com decisões técnicas e contexto durável que o próximo agente precisa saber. Não copie logs extensos.
4. Se uma decisão de arquitetura mudou, atualize `harness/docs/decisions.md` com contexto, decisão, alternativas e consequências.
5. Ao encerrar uma fase, apresente resumo do que foi feito, o que falta e como testar manualmente.

## 9. Como trabalhar

- Seja direto e econômico em explicações. Não exponha raciocínio interno privado.
- Não reescreva documentos inteiros quando uma alteração pontual basta.
- Se o repositório divergir da documentação, primeiro identifique a divergência e atualize o documento apropriado.
- Se faltar informação de negócio, implemente estrutura neutra e marque o campo como pendente. Não invente dados.
- Ao receber "continue", retome a primeira tarefa não concluída em `PROGRESS.md` após conferir o estado real do repositório.

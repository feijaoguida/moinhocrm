# Segurança

## Modelo de ameaça prioritário

1. Acesso de um tenant aos dados de outro tenant (IDOR/cross-tenant).
2. Escalada de privilégio por manipulação de papel, tenant ou IDs no cliente.
3. Roubo/reuso de sessão e brute force de login.
4. XSS via editor de texto, conteúdo, SEO, banners ou upload.
5. CSRF em mutações administrativas e formulários.
6. Upload malicioso ou exposição de arquivo privado.
7. Exposição de chaves de IA e segredos de integração.
8. Abuso de endpoints públicos, formulários e consumo de IA.
9. Publicação acidental de conteúdo privado/rascunho.
10. Cache ou domínio servindo conteúdo do tenant incorreto.

## Autenticação

- Hash de senha com Argon2id e parâmetros atuais recomendados.
- JWT validado com algoritmo explicitamente permitido, `iss`, `aud`, `sub`, `sid`, `iat`, `exp` e rotação de chaves planejada.
- Cookie HttpOnly, Secure em produção, SameSite Lax/Strict conforme fluxo, Path `/`.
- Sessão persistida com expiração, revogação e rotação.
- Se usar refresh token, gerar token randômico, armazenar somente hash e rotacionar a cada uso; detectar reuse.
- Logout revoga sessão no banco.
- Mensagens de login/recuperação não devem revelar se email existe.
- Recuperação usa token único, curto, armazenado como hash e invalidado após uso.
- Limitar tentativas e registrar eventos suspeitos.

## Autorização

- RBAC com permissões granulares, como `pages.read`, `pages.create`, `pages.publish`, `products.update`, `leads.read` e `settings.manage`.
- Papel é contexto de membership, não privilégio global inferido do email.
- Verificar permission + tenant + ownership em cada caso de uso.
- Negar por padrão.
- A UI apenas reflete permissões; não é camada de segurança.

## Tenant isolation

- Resolver tenant pelo host no servidor para o site público.
- No admin, resolver tenant ativo pela membership validada.
- Nunca confiar em `tenantId` de payload, query string, header customizado ou estado React.
- Consultas e mutações sempre filtradas pelo tenant.
- Domínio precisa estar ativo e verificado antes de servir conteúdo de produção.
- Adicionar testes automatizados negativos de tenant A tentando acessar recursos do tenant B.

## Proteções web

- Validar com Zod parâmetros, body, query e arquivos.
- CSP e headers de segurança com política compatível com Next.js, scripts necessários e fontes.
- Sanitizar rich text usando allowlist de tags/atributos e URLs seguras.
- Evitar `dangerouslySetInnerHTML`; se inevitável, só com output sanitizado no servidor.
- Validar redirects para evitar open redirect.
- Verificar Origin/Referer e estratégia CSRF nas mutações.
- Não aceitar CORS `*` com credenciais.
- Evitar detalhes internos em mensagens de erro.
- Rate-limit login, reset, contato, busca pública e IA.

## Uploads

- Lista de formatos permitidos por finalidade.
- Limite de tamanho e dimensões.
- Validar MIME real/assinatura, não apenas extensão.
- Gerar nomes/keys aleatórios e nunca usar o nome original como path.
- SVG bloqueado na primeira versão ou sanitizado com ferramenta confiável.
- Storage privado para documentos sensíveis; mídia pública apenas quando explicitamente publicada.
- URLs assinadas para assets privados.

## Segredos e IA

- Segredos somente em variáveis de ambiente ou armazenamento criptografado server-side.
- Nunca devolver chave do provedor para o navegador.
- Criptografia autenticada para chaves por tenant, com chave mestra fora do banco e plano de rotação.
- Redação de dados sensíveis em logs e prompts.
- Limites de custo, tokens, tamanho de entrada e frequência por tenant.
- IA não tem permissão direta para publicar ou alterar configurações críticas.

## Auditoria e LGPD

- Audit log para login administrativo, alterações de usuário/permissão, publicação, mudança de domínio, configuração de IA e exclusões relevantes.
- Registrar ator, tenant, ação, recurso, timestamp e metadados mínimos.
- Não registrar senhas, tokens, chaves, conteúdo de formulário completo ou dados excessivos.
- Definir retenção e processo de exportação/exclusão de dados pessoais.

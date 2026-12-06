# Assistente de IA no painel

## 1. Objetivo

Oferecer um copiloto editorial para acelerar criação e melhoria de conteúdo sem retirar do cliente o controle factual e editorial.

## 2. Casos de uso iniciais

- Sugerir headline/subheadline para hero.
- Reescrever texto institucional em diferentes tons.
- Criar resumo e descrição longa de produto a partir de atributos confirmados.
- Sugerir title SEO e meta description.
- Sugerir estrutura de artigo e perguntas frequentes.
- Sugerir alt text com base na imagem e contexto, com revisão.
- Sugerir CTA e microcopy.
- Melhorar clareza, gramática e escaneabilidade.
- Sugerir categorias/tags para conteúdo existente.

## 3. Contexto enviado ao modelo

Somente enviar dados necessários:
- Tenant e segmento.
- Tom de voz e idioma.
- Página/entidade e objetivo.
- Público-alvo.
- Palavras-chave/intenções informadas.
- Informações factuais fornecidas e marcadas como confirmadas.
- Limites e conteúdo que não pode ser inventado.

Não usar dados de outro tenant. Não enviar credenciais, dados de leads ou PII sem necessidade e base apropriada.

## 4. Arquitetura

- Interface de provedor independente.
- Adapter por fornecedor/modelo.
- Prompts versionados no projeto.
- Saídas estruturadas com schema Zod.
- Timeout, retry limitado, rate limit e limite de tokens/custo.
- Chaves apenas server-side, com criptografia autenticada quando persistidas por tenant.
- Log de execução sem segredo ou dado excessivo.

Não acoplar entidades CMS diretamente ao SDK de um único provedor.

## 5. Fluxo obrigatório

1. Usuário escolhe ação de IA.
2. Servidor valida permissão e tenant.
3. Sistema monta contexto permitido.
4. Provedor retorna output estruturado.
5. Servidor valida output com Zod.
6. UI mostra sugestão, alertas e campos alterados.
7. Usuário aceita, edita ou descarta.
8. Conteúdo aceito é salvo como draft e segue fluxo normal de revisão/publicação.

A IA não tem permissão para publicar automaticamente, mudar domínio, alterar usuários ou mudar configurações de segurança.

## 6. Guardrails editoriais

- Não inventar potência, capacidade, dimensões, materiais, certificações, preços, estoque, garantia, clientes ou resultados.
- Se faltar informação, perguntar ou deixar placeholder claro.
- Diferenciar fato fornecido, inferência e sugestão criativa.
- Não reproduzir textos dos concorrentes.
- Não gerar centenas de páginas semelhantes para tentar manipular SEO.
- Todo conteúdo deve passar por revisão humana antes de publicação.

## 7. Auditoria e custos

Registrar tipo de tarefa, tenant, usuário, provedor, modelo, versão do prompt, timestamp, status e consumo disponível. Aplicar cotas por tenant e alertas configuráveis. Não armazenar raciocínio interno do modelo.

## 8. Fora do escopo inicial

- Agentes autônomos com permissão de publicação.
- Fine-tuning.
- RAG com base documental completa.
- Chatbot público no site.
- MCP.
- Criação automática de imagens como requisito central.

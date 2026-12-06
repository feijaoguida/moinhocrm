export const PERMISSIONS = [
  { key: "tenants.manage", description: "Gerenciar tenants da plataforma" },
  { key: "domains.manage", description: "Gerenciar domínios do tenant" },
  { key: "users.read", description: "Visualizar usuários e papéis do tenant" },
  { key: "users.manage", description: "Gerenciar usuários, convites e papéis" },
  { key: "pages.read", description: "Visualizar páginas e revisões" },
  { key: "pages.create", description: "Criar novas páginas" },
  { key: "pages.update", description: "Editar páginas e seções" },
  { key: "pages.publish", description: "Publicar, agendar e despublicar páginas" },
  { key: "pages.delete", description: "Arquivar ou excluir páginas" },
  { key: "media.read", description: "Visualizar biblioteca de mídia" },
  { key: "media.manage", description: "Enviar, editar e excluir mídias" },
  { key: "products.read", description: "Visualizar catálogo de produtos" },
  { key: "products.manage", description: "Gerenciar produtos e categorias" },
  { key: "campaigns.manage", description: "Gerenciar banners e promoções" },
  { key: "articles.manage", description: "Gerenciar artigos e projetos/cases" },
  { key: "leads.read", description: "Visualizar leads e solicitações de orçamento" },
  { key: "leads.manage", description: "Atualizar status e triagem de leads" },
  { key: "seo.manage", description: "Gerenciar configurações e metadados de SEO" },
  { key: "ai.use", description: "Utilizar assistente de IA editorial" },
  { key: "ai.manage", description: "Gerenciar provedores e cotas de IA" },
  { key: "settings.manage", description: "Gerenciar configurações gerais do tenant" },
  { key: "audit.read", description: "Consultar trilha de auditoria do tenant" },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export interface SystemRoleDefinition {
  key: "TENANT_ADMIN" | "EDITOR" | "COMMERCIAL";
  name: string;
  description: string;
  permissions: readonly PermissionKey[];
}

export const SYSTEM_ROLE_DEFINITIONS: readonly SystemRoleDefinition[] = [
  {
    key: "TENANT_ADMIN",
    name: "Administrador do Tenant",
    description: "Acesso administrativo completo ao tenant.",
    permissions: PERMISSIONS.map((p) => p.key),
  },
  {
    key: "EDITOR",
    name: "Editor de Conteúdo",
    description: "Cria e publica páginas, mídia, catálogo, conteúdo e SEO.",
    permissions: [
      "pages.read",
      "pages.create",
      "pages.update",
      "pages.publish",
      "media.read",
      "media.manage",
      "products.read",
      "products.manage",
      "articles.manage",
      "seo.manage",
      "ai.use",
    ],
  },
  {
    key: "COMMERCIAL",
    name: "Comercial",
    description: "Acompanha leads, solicitações de orçamento e catálogo.",
    permissions: ["pages.read", "products.read", "leads.read", "leads.manage"],
  },
];

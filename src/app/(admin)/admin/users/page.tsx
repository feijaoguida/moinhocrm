import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { UsersManager } from "@/components/admin/users-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listTenantMembers, listTenantRoles } from "@/modules/users/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminUsersContent() {
  const gate = await requireAdminPageContext(["users.read", "users.manage"]);
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Usuários & Papéis">
        <p className="text-sm text-red-600">Sem permissão para visualizar usuários do tenant.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const [members, roles] = await Promise.all([
    listTenantMembers(auth.tenantId),
    listTenantRoles(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Usuários & Papéis"
      description="Gerencie a equipe do tenant e o controle de acesso por papel (RBAC)."
    >
      <UsersManager
        initialMembers={members.map((m) => ({
          id: m.id,
          status: m.status,
          createdAt: m.createdAt.toISOString(),
          user: {
            id: m.user.id,
            name: m.user.name,
            email: m.user.email,
            isActive: m.user.isActive,
            lastLoginAt: m.user.lastLoginAt ? m.user.lastLoginAt.toISOString() : null,
          },
          role: {
            id: m.role.id,
            key: m.role.key,
            name: m.role.name,
          },
        }))}
        roles={roles}
        canManage={hasPermission(auth, "users.manage")}
        currentUserId={auth.userId}
      />
    </AdminShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}

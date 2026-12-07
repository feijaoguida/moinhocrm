"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch } from "@/lib/admin/paths";

export interface MemberRow {
  id: string;
  status: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    lastLoginAt: string | null;
  };
  role: {
    id: string;
    key: string;
    name: string;
  };
}

export interface RoleRow {
  id: string;
  key: string;
  name: string;
  description: string | null;
}

export function UsersManager({
  initialMembers,
  roles,
  canManage,
  currentUserId,
}: {
  initialMembers: MemberRow[];
  roles: RoleRow[];
  canManage: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [members, setMembers] = useState<MemberRow[]>(initialMembers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState(roles[0]?.id ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refreshMembers() {
    const res = await adminFetch("/api/admin/users");
    if (res.ok) {
      const body = (await res.json()) as { members: MemberRow[] };
      setMembers(body.members);
    }
    router.refresh();
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await adminFetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, roleId }),
      });
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível criar o usuário.");
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      setMessage("Usuário adicionado ao tenant com sucesso!");
      await refreshMembers();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdateMember(
    membershipId: string,
    payload: { roleId?: string; status?: "ACTIVE" | "SUSPENDED" },
  ) {
    setMessage(null);
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/users/${membershipId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    if (!res.ok) {
      setErrorMessage(body?.error?.message ?? "Não foi possível atualizar o membro.");
      return;
    }
    setMessage("Permissões do usuário atualizadas.");
    await refreshMembers();
  }

  return (
    <div className="space-y-6">
      {message ? (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
        >
          {message}
        </p>
      ) : null}
      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      {canManage ? (
        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5 shadow-2xs"
        >
          <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            Adicionar Usuário ao Tenant
          </h2>
          <p className="mt-1 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
            Crie um novo operador ou vincule um usuário existente com papel RBAC específico.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              placeholder="Nome completo *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
            <input
              required
              type="email"
              placeholder="E-mail corporativo *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
            <input
              required
              type="password"
              minLength={8}
              placeholder="Senha inicial (min 8 chars) *"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
            <select
              aria-label="Papel do usuário"
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? "Criando..." : "+ Adicionar usuário"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xs">
        <div className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-5 py-3">
          <h2 className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            Equipe do Tenant ({members.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] text-xs uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              <tr>
                <th className="px-4 py-3">Usuário</th>
                <th className="px-4 py-3">Papel</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Último acesso</th>
                {canManage ? <th className="px-4 py-3 text-right">Ações</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-outline,#D4D6D9)]">
              {members.map((member) => {
                const isSelf = member.user.id === currentUserId;
                return (
                  <tr key={member.id} className="hover:bg-[#F9F9FA]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                        {member.user.name}{" "}
                        {isSelf ? (
                          <span className="ml-1 rounded bg-[var(--theme-surface-alt,#F2F3F4)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                            Você
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                        {member.user.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {canManage ? (
                        <select
                          aria-label={`Papel de ${member.user.name}`}
                          value={member.role.id}
                          onChange={(e) =>
                            void handleUpdateMember(member.id, { roleId: e.target.value })
                          }
                          className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)]"
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-[var(--theme-on-surface,#241F21)]">
                          {member.role.name}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          member.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-zinc-200 text-zinc-700"
                        }`}
                      >
                        {member.status === "ACTIVE" ? "Ativo" : member.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      {member.user.lastLoginAt
                        ? new Date(member.user.lastLoginAt).toLocaleString("pt-BR")
                        : "Nunca acessou"}
                    </td>
                    {canManage ? (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateMember(member.id, {
                              status: member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                            })
                          }
                          className={`rounded border px-3 py-1 text-xs font-semibold ${
                            member.status === "ACTIVE"
                              ? "border-red-200 text-red-700 hover:bg-red-50"
                              : "border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                          }`}
                        >
                          {member.status === "ACTIVE" ? "Suspender" : "Reativar"}
                        </button>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

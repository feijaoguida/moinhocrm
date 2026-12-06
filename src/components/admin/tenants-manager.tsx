"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface TenantRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  domains: { id: string; hostname: string; isPrimary: boolean; status: string }[];
  _count: { memberships: number; pages: number; products: number };
}

export function TenantsManager({
  initialTenants,
  activeTenantId,
}: {
  initialTenants: TenantRow[];
  activeTenantId: string;
}) {
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantRow[]>(initialTenants);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [primaryHostname, setPrimaryHostname] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/admin/tenants");
    if (res.ok) {
      const body = (await res.json()) as { tenants: TenantRow[] };
      setTenants(body.tenants);
    }
    router.refresh();
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug.trim() || undefined,
          primaryHostname,
        }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível criar o tenant.");
        return;
      }
      setName("");
      setSlug("");
      setPrimaryHostname("");
      setMessage("Novo tenant criado com papéis RBAC e domínio inicial!");
      await refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSwitch(tenantId: string) {
    setErrorMessage(null);
    const res = await fetch("/api/auth/switch-tenant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId }),
    });
    if (!res.ok) {
      setErrorMessage("Não foi possível alternar para este tenant.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {message ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
          {errorMessage}
        </p>
      ) : null}

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-lg border border-[#D4D6D9] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <input
          required
          placeholder="Nome do tenant *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-[#D4D6D9] px-3 py-2 text-sm"
        />
        <input
          placeholder="Slug (opcional)"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="rounded-md border border-[#D4D6D9] px-3 py-2 font-mono text-sm"
        />
        <input
          required
          placeholder="Domínio principal (ex: cliente.com.br) *"
          value={primaryHostname}
          onChange={(e) => setPrimaryHostname(e.target.value)}
          className="rounded-md border border-[#D4D6D9] px-3 py-2 font-mono text-sm"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-[#F58321] px-4 py-2 text-xs font-bold uppercase text-[#241F21] hover:opacity-90 disabled:opacity-60"
        >
          {isSubmitting ? "Criando..." : "+ Criar Tenant"}
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D4D6D9] bg-[#F9F9FA] text-xs uppercase text-[#5C5C5C]">
            <tr>
              <th className="px-4 py-3">Tenant</th>
              <th className="px-4 py-3">Domínios</th>
              <th className="px-4 py-3">Recursos</th>
              <th className="px-4 py-3 text-right">Contexto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4D6D9]">
            {tenants.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#241F21]">{t.name}</p>
                  <p className="font-mono text-xs text-[#5C5C5C]">{t.slug}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#5C5C5C]">
                  {t.domains.map((d) => d.hostname).join(", ") || "—"}
                </td>
                <td className="px-4 py-3 text-xs text-[#5C5C5C]">
                  {t._count.pages} pág. · {t._count.products} prod. · {t._count.memberships} usr.
                </td>
                <td className="px-4 py-3 text-right">
                  {t.id === activeTenantId ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      Ativo agora
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSwitch(t.id)}
                      className="rounded border border-[#241F21] px-3 py-1 text-xs font-semibold text-[#241F21] hover:bg-[#F2F3F4]"
                    >
                      Acessar tenant →
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PlatformPlanView } from "@/modules/plans/service";

interface PlanFormState {
  key: string;
  name: string;
  badge: string;
  subtitle: string;
  priceLabel: string;
  billingCycle: "custom" | "monthly" | "yearly";
  ctaLabel: string;
  featuresText: string;
  isFeatured: boolean;
  isActive: boolean;
  position: number;
}

const EMPTY_FORM: PlanFormState = {
  key: "",
  name: "",
  badge: "",
  subtitle: "",
  priceLabel: "Sob consulta",
  billingCycle: "custom",
  ctaLabel: "Solicitar demonstração",
  featuresText: "",
  isFeatured: false,
  isActive: true,
  position: 0,
};

export function BackofficePlansManager({ initialPlans }: { initialPlans: PlatformPlanView[] }) {
  const router = useRouter();
  const [plans, setPlans] = useState<PlatformPlanView[]>(initialPlans);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlanFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/backoffice/plans");
    if (res.ok) {
      const body = (await res.json()) as { plans: PlatformPlanView[] };
      setPlans(body.plans);
    }
    router.refresh();
  }

  function startEdit(plan: PlatformPlanView) {
    setEditingId(plan.id);
    setForm({
      key: plan.key,
      name: plan.name,
      badge: plan.badge ?? "",
      subtitle: plan.subtitle,
      priceLabel: plan.priceLabel,
      billingCycle:
        plan.billingCycle === "monthly" || plan.billingCycle === "yearly"
          ? plan.billingCycle
          : "custom",
      ctaLabel: plan.ctaLabel,
      featuresText: plan.features.join("\n"),
      isFeatured: plan.isFeatured,
      isActive: plan.isActive,
      position: plan.position,
    });
    setMessage(null);
    setErrorMessage(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setErrorMessage(null);

    const features = form.featuresText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      const endpoint = editingId ? `/api/backoffice/plans/${editingId}` : "/api/backoffice/plans";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: form.key.trim(),
          name: form.name.trim(),
          badge: form.badge.trim() || null,
          subtitle: form.subtitle.trim(),
          priceLabel: form.priceLabel.trim() || "Sob consulta",
          billingCycle: form.billingCycle,
          ctaLabel: form.ctaLabel.trim() || "Solicitar demonstração",
          features,
          isFeatured: form.isFeatured,
          isActive: form.isActive,
          position: Number(form.position) || 0,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao salvar plano.");
        return;
      }

      setMessage(editingId ? "Plano atualizado com sucesso." : "Novo plano criado com sucesso.");
      cancelEdit();
      await refresh();
    } catch {
      setErrorMessage("Falha de comunicação ao salvar plano.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(plan: PlatformPlanView) {
    if (!window.confirm(`Excluir o plano "${plan.name}" (${plan.key})?`)) return;
    setBusyId(plan.id);
    setMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/backoffice/plans/${plan.id}`, { method: "DELETE" });
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível excluir o plano.");
        return;
      }

      if (editingId === plan.id) cancelEdit();
      setMessage(`Plano "${plan.name}" excluído.`);
      await refresh();
    } finally {
      setBusyId(null);
    }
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

      <section className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <div className="flex items-center justify-between border-b border-[var(--platform-outline,#DCE3F1)] pb-3">
          <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
            {editingId ? "Editar Plano" : "Novo Plano SaaS"}
          </h2>
          {editingId ? (
            <button
              type="button"
              onClick={cancelEdit}
              className="text-xs font-semibold text-[var(--platform-text-secondary,#475569)] hover:underline"
            >
              Cancelar edição
            </button>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Chave (slug) *
            </label>
            <input
              required
              value={form.key}
              onChange={(e) => setForm({ ...form, key: e.target.value })}
              placeholder="ex: growth"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Nome do Plano *
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Growth"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Selo / Badge (opcional)
            </label>
            <input
              value={form.badge}
              onChange={(e) => setForm({ ...form, badge: e.target.value })}
              placeholder="Mais procurado"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Subtítulo *
            </label>
            <input
              required
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Descrição comercial objetiva do formato"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Rótulo de Preço *
            </label>
            <input
              required
              value={form.priceLabel}
              onChange={(e) => setForm({ ...form, priceLabel: e.target.value })}
              placeholder="Proposta sob consulta"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Ciclo de Cobrança
            </label>
            <select
              value={form.billingCycle}
              onChange={(e) =>
                setForm({
                  ...form,
                  billingCycle: e.target.value as "custom" | "monthly" | "yearly",
                })
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            >
              <option value="custom">Sob consulta</option>
              <option value="monthly">Mensal</option>
              <option value="yearly">Anual</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Texto do Botão (CTA)
            </label>
            <input
              value={form.ctaLabel}
              onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Ordem (posição)
            </label>
            <input
              type="number"
              min={0}
              value={form.position}
              onChange={(e) => setForm({ ...form, position: Number(e.target.value) || 0 })}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Itens incluídos (1 por linha) *
            </label>
            <textarea
              required
              rows={4}
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              placeholder={"Page Builder completo\nDomínio próprio com SSL\nSuporte técnico"}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 md:col-span-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--platform-on-surface,#11182E)]">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="h-4 w-4 rounded border-[var(--platform-outline,#DCE3F1)]"
              />
              <span>Destacar card na Landing Page</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--platform-on-surface,#11182E)]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-[var(--platform-outline,#DCE3F1)]"
              />
              <span>Ativo / Visível no site</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[var(--platform-action,#2563EB)] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Salvando..." : editingId ? "Salvar Alterações" : "+ Criar Plano"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white">
        <div className="border-b border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] px-5 py-3.5">
          <h2 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
            Planos Cadastrados ({plans.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] text-xs uppercase text-[var(--platform-text-secondary,#475569)]">
              <tr>
                <th className="px-4 py-3">Ordem / Chave</th>
                <th className="px-4 py-3">Plano & Rótulo</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tenants</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--platform-outline,#DCE3F1)]">
              {plans.map((plan) => (
                <tr key={plan.id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    <span className="mr-2 font-bold text-[var(--platform-on-surface,#11182E)]">
                      #{plan.position}
                    </span>
                    <span className="text-[var(--platform-text-secondary,#475569)]">
                      {plan.key}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-[var(--platform-on-surface,#11182E)]">
                        {plan.name}
                      </p>
                      {plan.isFeatured ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                          Destaque
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
                      {plan.priceLabel}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        plan.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {plan.isActive ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--platform-text-secondary,#475569)]">
                    {plan.tenantCount ?? 0} tenant(s)
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(plan)}
                        className="rounded border border-[var(--platform-outline,#DCE3F1)] px-3 py-1 text-xs font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={busyId === plan.id}
                        onClick={() => handleDelete(plan)}
                        className="rounded border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useState } from "react";
import { adminFetch } from "@/lib/admin/paths";

export function AccountSecurityForm({ email, name }: { email: string; name: string }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);

    if (newPassword !== confirmPassword) {
      setErrorMessage("A confirmação da nova senha não confere.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await adminFetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível alterar a senha.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Senha alterada com sucesso! Outras sessões ativas foram revogadas.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5">
        <p className="text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
          Conta conectada
        </p>
        <p className="mt-1 text-base font-bold text-[var(--theme-on-surface,#241F21)]">{name}</p>
        <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">{email}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6"
      >
        <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
          Alterar Minha Senha
        </h2>

        {message ? (
          <p className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {message}
          </p>
        ) : null}
        {errorMessage ? (
          <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {errorMessage}
          </p>
        ) : null}

        <div>
          <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
            Senha atual *
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
            Nova senha (mínimo 8 caracteres) *
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
            Confirmar nova senha *
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
        >
          {isSaving ? "Salvando..." : "Atualizar senha"}
        </button>
      </form>
    </div>
  );
}

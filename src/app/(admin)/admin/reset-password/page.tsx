"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { adminFetch, resolveClientTenantBasePath, withAdminPath } from "@/lib/admin/paths";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    if (!token) {
      setErrorMessage("Link de redefinição inválido ou incompleto.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("A confirmação de senha não confere.");
      return;
    }
    setLoading(true);
    try {
      const res = await adminFetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível redefinir a senha.");
        return;
      }
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--theme-primary,#11182E)] p-6">
      <div className="w-full max-w-md space-y-5 rounded-xl border border-[var(--theme-outline,#DCE3F1)] bg-white p-8 shadow-2xl">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--theme-action,#2563EB)]">
            Redefinição de Senha
          </p>
          <h1 className="font-display text-2xl font-bold uppercase text-[var(--theme-on-surface,#11182E)]">
            Definir nova senha
          </h1>
        </div>

        {done ? (
          <div className="space-y-4">
            <p className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              Senha redefinida com sucesso! Faça login com sua nova senha.
            </p>
            <Link
              href={withAdminPath(resolveClientTenantBasePath(), "/login")}
              className="block w-full rounded-md bg-[var(--theme-action,#2563EB)] py-2.5 text-center text-xs font-bold uppercase text-[var(--theme-on-action,#FFFFFF)]"
            >
              Ir para o login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage ? (
              <p className="rounded border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {errorMessage}
              </p>
            ) : null}
            <div>
              <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#475569)]">
                Nova senha (mínimo 8 caracteres) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--theme-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--theme-on-surface,#11182E)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#475569)]">
                Confirmar nova senha *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--theme-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--theme-on-surface,#11182E)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[var(--theme-action,#2563EB)] py-2.5 text-xs font-bold uppercase text-[var(--theme-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-60"
            >
              {loading ? "Salvando..." : "Redefinir senha"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-white">Carregando...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

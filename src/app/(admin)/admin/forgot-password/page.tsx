"use client";

import Link from "next/link";
import { useState } from "react";
import { adminFetch, resolveClientTenantBasePath, withAdminPath } from "@/lib/admin/paths";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setLoading(true);
    try {
      const res = await adminFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = (await res.json().catch(() => null)) as {
        message?: string;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível processar a solicitação.");
        return;
      }
      setMessage(
        body?.message ?? "Se o e-mail estiver cadastrado, enviaremos as instruções de redefinição.",
      );
      setEmail("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--theme-primary,#11182E)] p-6">
      <div className="w-full max-w-md space-y-5 rounded-xl border border-[var(--theme-outline,#DCE3F1)] bg-white p-8 shadow-2xl">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--theme-action,#2563EB)]">
            Recuperação de Acesso
          </p>
          <h1 className="font-display text-2xl font-bold uppercase text-[var(--theme-on-surface,#11182E)]">
            Esqueci minha senha
          </h1>
          <p className="mt-1 text-xs text-[var(--theme-text-secondary,#475569)]">
            Informe seu e-mail corporativo para receber o link de redefinição (válido por 1 hora).
          </p>
        </div>

        {message ? (
          <p className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            {message}
          </p>
        ) : null}
        {errorMessage ? (
          <p className="rounded border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {errorMessage}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#475569)]">
              E-mail *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@empresa.com.br"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--theme-on-surface,#11182E)]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[var(--theme-action,#2563EB)] py-2.5 text-xs font-bold uppercase text-[var(--theme-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Enviando..." : "Enviar link de redefinição"}
          </button>
        </form>

        <div className="text-center">
          <Link
            href={withAdminPath(resolveClientTenantBasePath(), "/login")}
            className="text-xs font-semibold text-[var(--theme-action,#2563EB)] hover:underline"
          >
            ← Voltar para o login
          </Link>
        </div>
      </div>
    </main>
  );
}

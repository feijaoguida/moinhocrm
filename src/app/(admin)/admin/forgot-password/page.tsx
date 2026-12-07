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
    <main className="flex min-h-screen items-center justify-center bg-[#241F21] p-6">
      <div className="w-full max-w-md space-y-5 rounded-lg border border-[#3E3739] bg-white p-8 shadow-2xl">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#A34C00]">
            Recuperação de Acesso
          </p>
          <h1 className="font-display text-2xl font-bold uppercase text-[#241F21]">
            Esqueci minha senha
          </h1>
          <p className="mt-1 text-xs text-[#5C5C5C]">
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
            <label className="block text-xs font-semibold uppercase text-[#5C5C5C]">E-mail *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@empresa.com.br"
              className="mt-1 w-full rounded-md border border-[#D4D6D9] px-3 py-2 text-sm text-[#241F21]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#F58321] py-2.5 text-xs font-bold uppercase text-[#241F21] hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Enviando..." : "Enviar link de redefinição"}
          </button>
        </form>

        <div className="text-center">
          <Link
            href={withAdminPath(resolveClientTenantBasePath(), "/login")}
            className="text-xs font-semibold text-[#A34C00] hover:underline"
          >
            ← Voltar para o login
          </Link>
        </div>
      </div>
    </main>
  );
}

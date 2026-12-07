"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function LoginForm({
  redirectTo = "/admin",
  loginEndpoint = "/api/auth/login",
  forgotPasswordHref = "/admin/forgot-password",
  showForgotPassword = true,
  emailPlaceholder = "contato@empresa.com.br",
}: {
  redirectTo?: string;
  loginEndpoint?: string;
  forgotPasswordHref?: string;
  showForgotPassword?: boolean;
  emailPlaceholder?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(loginEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Não foi possível entrar.");
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMessage("Erro de comunicação ao tentar autenticar.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label
          htmlFor="email"
          className="block text-xs font-semibold uppercase tracking-wide text-[var(--platform-text-secondary,var(--theme-text-secondary,#475569))]"
        >
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 block w-full rounded-md border border-[var(--platform-outline,var(--theme-outline,#DCE3F1))] bg-white px-3 py-2 text-sm text-[var(--platform-on-surface,var(--theme-on-surface,#11182E))] shadow-2xs focus:border-[var(--platform-action,var(--theme-action,#2563EB))] focus:outline-none focus:ring-1 focus:ring-[var(--platform-action,var(--theme-action,#2563EB))]"
          placeholder={emailPlaceholder}
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-xs font-semibold uppercase tracking-wide text-[var(--platform-text-secondary,var(--theme-text-secondary,#475569))]"
        >
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 block w-full rounded-md border border-[var(--platform-outline,var(--theme-outline,#DCE3F1))] bg-white px-3 py-2 text-sm text-[var(--platform-on-surface,var(--theme-on-surface,#11182E))] shadow-2xs focus:border-[var(--platform-action,var(--theme-action,#2563EB))] focus:outline-none focus:ring-1 focus:ring-[var(--platform-action,var(--theme-action,#2563EB))]"
        />
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-md bg-[var(--platform-action,var(--theme-action,#2563EB))] px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--platform-on-action,var(--theme-on-action,#FFFFFF))] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Entrando..." : "Entrar no Painel"}
      </button>

      {showForgotPassword ? (
        <div className="text-center">
          <Link
            href={forgotPasswordHref}
            className="text-xs font-semibold text-[var(--platform-action,var(--theme-action,#2563EB))] hover:underline"
          >
            Esqueci minha senha
          </Link>
        </div>
      ) : null}
    </form>
  );
}

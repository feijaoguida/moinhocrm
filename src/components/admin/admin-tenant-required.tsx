import Link from "next/link";
import { RkSpaceLogo } from "@/components/shared/rkspace-logo";

export function AdminTenantRequired() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--theme-surface-alt,#F5F7FB)] px-4 py-12">
      <div className="w-full max-w-lg space-y-5 rounded-2xl border border-[var(--theme-outline,#DCE3F1)] bg-white p-8 shadow-sm">
        <div className="space-y-3 border-b border-[var(--theme-outline,#DCE3F1)] pb-4">
          <RkSpaceLogo variant="light" size="sm" />
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#2563EB)]">
              Acesso Restrito por Empresa
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--theme-on-surface,#11182E)]">
              Selecione o endereço da sua empresa
            </h1>
            <p className="text-sm text-[var(--theme-text-secondary,#475569)]">
              O painel administrativo{" "}
              <code className="font-mono text-[var(--theme-on-surface,#11182E)]">/admin</code> é
              isolado por domínio ou identificador da empresa e não é acessado pela raiz da
              plataforma.
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface-alt,#F5F7FB)] p-4 text-xs text-[var(--theme-on-surface,#11182E)]">
          <p className="font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#475569)]">
            Como acessar o painel da sua empresa:
          </p>
          <p>
            • Pelo endereço da plataforma:{" "}
            <code className="font-mono font-semibold">/[sua-empresa]/admin</code> (ex.:{" "}
            <Link
              href="/moinhomaquinas/admin/login"
              className="font-semibold text-[var(--theme-action,#2563EB)] underline"
            >
              /moinhomaquinas/admin
            </Link>
            )
          </p>
          <p>
            • Pelo subdomínio ou domínio próprio:{" "}
            <code className="font-mono font-semibold">https://suaempresa.com.br/admin</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Link
            href="/"
            className="rounded-lg border border-[var(--theme-outline,#DCE3F1)] px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#11182E)] hover:bg-[var(--theme-surface-alt,#F5F7FB)]"
          >
            ← Página Inicial
          </Link>
          <Link
            href="/backoffice/login"
            className="rounded-lg bg-[var(--theme-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-white hover:opacity-90"
          >
            Acesso Super Admin (/backoffice)
          </Link>
        </div>
      </div>
    </main>
  );
}

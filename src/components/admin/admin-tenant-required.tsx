import Link from "next/link";

export function AdminTenantRequired() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F2F3F4] px-4 py-12">
      <div className="w-full max-w-lg space-y-5 rounded-xl border border-[#D4D6D9] bg-white p-8 shadow-sm">
        <div className="space-y-2 border-b border-[#D4D6D9] pb-4">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
            Acesso Restrito por Empresa
          </p>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[#241F21]">
            Selecione o endereço da sua empresa
          </h1>
          <p className="text-sm text-[#5C5C5C]">
            O painel administrativo <code className="font-mono text-[#241F21]">/admin</code> é
            isolado por domínio ou identificador da empresa e não é acessado pela raiz da
            plataforma.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-[#D4D6D9] bg-[#F2F3F4]/70 p-4 text-xs text-[#241F21]">
          <p className="font-semibold uppercase tracking-wide text-[#5C5C5C]">
            Como acessar o painel da sua empresa:
          </p>
          <p>
            • Pelo endereço da plataforma:{" "}
            <code className="font-mono font-semibold">/[sua-empresa]/admin</code> (ex.:{" "}
            <Link
              href="/moinhomaquinas/admin/login"
              className="font-semibold text-[#A34C00] underline"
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
            className="rounded-md border border-[#D4D6D9] px-4 py-2 text-xs font-semibold text-[#241F21] hover:bg-[#F2F3F4]"
          >
            ← Página Inicial
          </Link>
          <Link
            href="/backoffice/login"
            className="rounded-md bg-[#241F21] px-4 py-2 text-xs font-bold uppercase text-white hover:opacity-90"
          >
            Acesso Super Admin (/backoffice)
          </Link>
        </div>
      </div>
    </main>
  );
}

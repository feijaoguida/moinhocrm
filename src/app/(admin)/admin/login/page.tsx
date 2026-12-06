import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { getCurrentAuthContext } from "@/modules/auth/service";

async function LoginRedirectGate() {
  const auth = await getCurrentAuthContext();
  if (auth) {
    redirect("/admin");
  }
  return <LoginForm />;
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F2F3F4] px-4 py-12">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-[#D4D6D9] bg-white p-6 shadow-sm">
        <div className="space-y-1 border-b border-[#D4D6D9] pb-4">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">Moinho CMS</p>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[#241F21]">
            Acesso administrativo
          </h1>
          <p className="text-sm text-[#5C5C5C]">
            Entre com suas credenciais para acessar o painel.
          </p>
        </div>

        <Suspense fallback={<p className="text-sm text-[#5C5C5C]">Verificando sessão atual...</p>}>
          <LoginRedirectGate />
        </Suspense>
      </div>
    </main>
  );
}

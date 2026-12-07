import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { getCurrentPlatformAuthContext } from "@/modules/auth/service";

async function BackofficeLoginGate() {
  const auth = await getCurrentPlatformAuthContext();
  if (auth?.isPlatformAdmin) {
    redirect("/backoffice");
  }
  return (
    <LoginForm
      redirectTo="/backoffice"
      loginEndpoint="/api/backoffice/auth/login"
      showForgotPassword={false}
      emailPlaceholder="superadmin@plataforma.com"
    />
  );
}

export default function BackofficeLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#181416] px-4 py-12">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-[#342D30] bg-white p-6 shadow-xl">
        <div className="space-y-1 border-b border-[#D4D6D9] pb-4">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
            Platform Super Admin
          </p>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[#241F21]">
            Backoffice SaaS
          </h1>
          <p className="text-sm text-[#5C5C5C]">
            Entre com sua conta de administrador da plataforma para gerenciar tenants e domínios.
          </p>
        </div>

        <Suspense fallback={<p className="text-sm text-[#5C5C5C]">Verificando sessão atual...</p>}>
          <BackofficeLoginGate />
        </Suspense>
      </div>
    </main>
  );
}

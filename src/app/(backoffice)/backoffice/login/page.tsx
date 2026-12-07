import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { RkSpaceLogo } from "@/components/shared/rkspace-logo";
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
      emailPlaceholder="superadmin@rkspace.com.br"
    />
  );
}

export default function BackofficeLoginPage() {
  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--platform-primary,#11182E)] px-4 py-12"
      style={{
        backgroundImage:
          "radial-gradient(circle at 20% 20%, rgba(37,99,235,0.28), transparent 45%), radial-gradient(circle at 80% 80%, rgba(102,87,232,0.28), transparent 45%)",
      }}
    >
      <div className="relative w-full max-w-sm space-y-6 rounded-2xl border border-white/15 bg-white p-7 shadow-2xl">
        <div className="space-y-3 border-b border-[var(--platform-outline,#DCE3F1)] pb-4">
          <RkSpaceLogo variant="light" size="md" />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--platform-action,#2563EB)]">
              Platform Super Admin
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--platform-on-surface,#11182E)]">
              Backoffice SaaS
            </h1>
            <p className="mt-1 text-sm text-[var(--platform-text-secondary,#475569)]">
              Entre com sua conta de administrador da plataforma para gerenciar empresas e domínios.
            </p>
          </div>
        </div>

        <Suspense
          fallback={
            <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
              Verificando sessão atual...
            </p>
          }
        >
          <BackofficeLoginGate />
        </Suspense>
      </div>
    </main>
  );
}

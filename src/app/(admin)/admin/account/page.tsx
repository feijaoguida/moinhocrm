import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountSecurityForm } from "@/components/admin/account-security-form";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentAuthContext } from "@/modules/auth/service";

async function AdminAccountContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      auth={auth}
      title="Minha Conta"
      description="Gerencie a segurança do seu acesso ao painel administrativo."
    >
      <AccountSecurityForm email={auth.email} name={auth.name} />
    </AdminShell>
  );
}

export default function AdminAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminAccountContent />
    </Suspense>
  );
}

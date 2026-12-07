"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ExitSupportModeButton({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleExit() {
    setLoading(true);
    try {
      const res = await fetch("/api/backoffice/impersonation/exit", {
        method: "POST",
      });
      if (res.ok) {
        router.push(`/backoffice/tenants/${tenantId}`);
        router.refresh();
      } else {
        router.push("/backoffice");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleExit}
      disabled={loading}
      className="rounded bg-[var(--theme-primary,#241F21)] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white hover:opacity-90 disabled:opacity-60"
    >
      {loading ? "Encerrando..." : "Encerrar suporte e voltar ao Backoffice"}
    </button>
  );
}

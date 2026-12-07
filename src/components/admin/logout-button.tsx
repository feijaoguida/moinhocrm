"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton({
  redirectTo = "/admin/login",
  logoutEndpoint = "/api/auth/logout",
}: {
  redirectTo?: string;
  logoutEndpoint?: string;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogout() {
    setIsLoading(true);
    try {
      await fetch(logoutEndpoint, {
        method: "POST",
      });
      router.push(redirectTo);
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoading}
      className="shrink-0 rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition hover:border-[var(--platform-cyan,var(--theme-accent,#22C6D8))] hover:text-[var(--platform-cyan,var(--theme-accent,#22C6D8))] disabled:opacity-60"
    >
      {isLoading ? "Saindo..." : "Sair"}
    </button>
  );
}

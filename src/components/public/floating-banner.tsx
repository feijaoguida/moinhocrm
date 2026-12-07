"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

export interface FloatingBannerItem {
  id: string;
  title: string;
  placement: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  desktopImageId: string | null;
}

const DISMISS_EVENT = "moinho-floating-banner-dismiss";
const STORAGE_PREFIX = "moinho_banner_dismissed_";

function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  const trimmed = path.trim();
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeadingSlash.length > 1 && withLeadingSlash.endsWith("/")
    ? withLeadingSlash.slice(0, -1)
    : withLeadingSlash;
}

function matchesPlacement(placement: string, currentPath: string): boolean {
  if (placement === "floating:all") return true;
  if (placement === "floating:home") return currentPath === "/";
  if (placement.startsWith("floating:/")) {
    const targetPath = normalizePath(placement.slice("floating:".length));
    return currentPath === targetPath;
  }
  return false;
}

function subscribeDismissed(callback: () => void) {
  window.addEventListener(DISMISS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(DISMISS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getDismissedKeySnapshot(): string {
  try {
    const dismissed: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX) && window.sessionStorage.getItem(key) === "1") {
        dismissed.push(key.slice(STORAGE_PREFIX.length));
      }
    }
    return dismissed.sort().join(",");
  } catch {
    return "";
  }
}

function getServerDismissedSnapshot(): string {
  return "";
}

export function FloatingBanner({
  banners,
  basePath = "",
}: {
  banners: FloatingBannerItem[];
  basePath?: string;
}) {
  const pathname = usePathname();
  const dismissedJoined = useSyncExternalStore(
    subscribeDismissed,
    getDismissedKeySnapshot,
    getServerDismissedSnapshot,
  );
  const dismissedIds = dismissedJoined ? dismissedJoined.split(",") : [];

  const rawPath = normalizePath(pathname ?? "/");
  const cleanBase = basePath ? normalizePath(basePath) : "";
  const currentPath =
    cleanBase && (rawPath === cleanBase || rawPath.startsWith(`${cleanBase}/`))
      ? normalizePath(rawPath.slice(cleanBase.length) || "/")
      : rawPath;
  if (
    currentPath.startsWith("/preview") ||
    currentPath.startsWith("/admin") ||
    currentPath.startsWith("/backoffice")
  ) {
    return null;
  }

  const activeBanner = banners.find(
    (b) => !dismissedIds.includes(b.id) && matchesPlacement(b.placement, currentPath),
  );

  if (!activeBanner) {
    return null;
  }

  function handleDismiss(id: string) {
    try {
      window.sessionStorage.setItem(`${STORAGE_PREFIX}${id}`, "1");
      window.dispatchEvent(new Event(DISMISS_EVENT));
    } catch {
      // Ignora falha de sessionStorage
    }
  }

  const rawCtaHref = activeBanner.ctaHref?.trim() || null;
  const ctaHref = rawCtaHref ? withBasePath(basePath, rawCtaHref) : null;
  const isExternalCta = Boolean(ctaHref && /^https?:\/\//i.test(ctaHref));

  return (
    <aside
      aria-label="Aviso promocional"
      className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm overflow-hidden rounded-lg border border-[#3E3739] bg-[#241F21] text-white shadow-2xl"
    >
      <button
        type="button"
        onClick={() => handleDismiss(activeBanner.id)}
        aria-label="Fechar banner flutuante"
        className="absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[#3E3739] bg-[#241F21]/90 text-xs font-bold text-white transition-colors hover:border-[#F58321] hover:text-[#F58321]"
      >
        ✕
      </button>

      {activeBanner.desktopImageId ? (
        <div className="border-b border-[#3E3739] bg-[#2E282A]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath(basePath, `/api/media/${activeBanner.desktopImageId}`)}
            alt={activeBanner.title}
            className="h-36 w-full object-cover"
          />
        </div>
      ) : null}

      <div className="space-y-3 p-4 pr-10">
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#3E3739] bg-[#2E282A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F58321]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F58321]" aria-hidden="true" />
          Destaque
        </span>

        <p className="text-sm font-semibold leading-snug text-white">{activeBanner.title}</p>

        {activeBanner.ctaLabel && ctaHref ? (
          isExternalCta ? (
            <a
              href={ctaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded bg-[#F58321] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#241F21] transition-opacity hover:opacity-90"
            >
              {activeBanner.ctaLabel}
            </a>
          ) : (
            <Link
              href={ctaHref}
              className="inline-flex items-center justify-center rounded bg-[#F58321] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#241F21] transition-opacity hover:opacity-90"
            >
              {activeBanner.ctaLabel}
            </Link>
          )
        ) : null}
      </div>
    </aside>
  );
}

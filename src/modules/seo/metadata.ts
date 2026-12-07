import type { Metadata } from "next";

/**
 * Derives a safe base origin URL from a verified tenant hostname.
 */
export function buildBaseOrigin(hostname: string, protocolOverride?: "http" | "https"): string {
  const cleanHost = hostname.trim().toLowerCase();
  if (protocolOverride) {
    return `${protocolOverride}://${cleanHost}`;
  }

  const hostWithoutPort = cleanHost.split(":")[0] ?? cleanHost;
  const isLocal =
    hostWithoutPort === "localhost" ||
    hostWithoutPort.endsWith(".localhost") ||
    hostWithoutPort.endsWith(".local") ||
    hostWithoutPort.startsWith("127.0.0.1");
  const protocol = isLocal ? "http" : "https";
  return `${protocol}://${cleanHost}`;
}

export interface BuildPageMetadataInput {
  baseOrigin: string;
  path: string;
  title: string;
  description?: string | null;
  canonicalUrl?: string | null;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  ogImageUrl?: string | null;
  faviconUrl?: string | null;
  brandName?: string | null;
  type?: "website" | "article";
  googleSiteVerification?: string | null;
}

/**
 * Builds Next.js Metadata API objects with metadataBase, canonical, robots, Open Graph, and Twitter tags.
 */
export function buildPageMetadata(input: BuildPageMetadataInput): Metadata {
  const normalizedPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const resolvedCanonical = input.canonicalUrl?.trim() || `${input.baseOrigin}${normalizedPath}`;
  const allowIndex = input.robotsIndex ?? true;
  const allowFollow = input.robotsFollow ?? true;

  return {
    metadataBase: new URL(input.baseOrigin),
    title: input.title,
    description: input.description ?? undefined,
    alternates: {
      canonical: resolvedCanonical,
    },
    robots: {
      index: allowIndex,
      follow: allowFollow,
    },
    openGraph: {
      title: input.title,
      description: input.description ?? undefined,
      url: resolvedCanonical,
      siteName: input.brandName ?? undefined,
      type: input.type ?? "website",
      ...(input.ogImageUrl ? { images: [{ url: input.ogImageUrl }] } : {}),
    },
    twitter: {
      card: input.ogImageUrl ? "summary_large_image" : "summary",
      title: input.title,
      description: input.description ?? undefined,
    },
    ...(input.faviconUrl ? { icons: { icon: input.faviconUrl } } : {}),
    ...(input.googleSiteVerification
      ? { verification: { google: input.googleSiteVerification } }
      : {}),
  };
}

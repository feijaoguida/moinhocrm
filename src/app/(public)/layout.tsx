import { Suspense, type ReactNode } from "react";
import { AnalyticsScripts } from "@/components/public/analytics-scripts";
import { FloatingBanner } from "@/components/public/floating-banner";
import { getActiveFloatingBanners } from "@/modules/campaigns/service";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";

async function PublicRuntimeSlots() {
  const tenant = await getPublicTenantContext();
  if (!tenant) {
    return null;
  }

  const [banners, settings] = await Promise.all([
    getActiveFloatingBanners(tenant.tenantId),
    getTenantSiteSettings(tenant.tenantId),
  ]);

  return (
    <>
      <AnalyticsScripts
        ga4MeasurementId={settings.ga4MeasurementId}
        gtmContainerId={settings.gtmContainerId}
      />
      {banners.length > 0 ? (
        <FloatingBanner
          basePath={tenant.basePath}
          banners={banners.map((b) => ({
            id: b.id,
            title: b.title,
            placement: b.placement,
            ctaLabel: b.ctaLabel,
            ctaHref: b.ctaHref,
            desktopImageId: b.desktopImageId,
          }))}
        />
      ) : null}
    </>
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <PublicRuntimeSlots />
      </Suspense>
    </>
  );
}

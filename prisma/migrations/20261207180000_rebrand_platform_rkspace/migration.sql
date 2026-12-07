-- Rebrand platform defaults from MoinhoCMS to RKSpace (preserving all tenant data)
ALTER TABLE "PlatformSetting" ALTER COLUMN "brandName" SET DEFAULT 'RKSpace';
ALTER TABLE "PlatformSetting" ALTER COLUMN "themeKey" SET DEFAULT 'rkspace-saas';

UPDATE "PlatformSetting"
SET
  "brandName" = 'RKSpace',
  "tagline" = 'Seu negócio. Seu espaço digital.',
  "themeKey" = 'rkspace-saas',
  "logoUrl" = COALESCE("logoUrl", '/brand/rkspace-logo.svg'),
  "darkLogoUrl" = COALESCE("darkLogoUrl", '/brand/rkspace-logo-dark.svg'),
  "faviconUrl" = COALESCE("faviconUrl", '/brand/rkspace-icon.svg')
WHERE "id" = 'default'
  AND (
    "brandName" IN ('MoinhoCMS', 'Moinho CMS', 'moinhocrm', 'MoinhoCRM')
    OR ("themeKey" = 'industrial-default' AND "themeTokens" IS NULL)
  );


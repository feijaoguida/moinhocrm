import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { FloatingWhatsappButton } from "@/components/public/floating-whatsapp-button";
import { MobileNav } from "@/components/public/mobile-nav";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { buildOrganizationJsonLd, buildWebSiteJsonLd } from "@/modules/seo/json-ld";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import type { ThemeKey } from "@/modules/themes/registry";

export interface PublicMenuItem {
  id: string;
  parentId?: string | null;
  label: string;
  href: string;
  openInNewTab: boolean;
}

const FALLBACK_NAV: readonly { label: string; href: string }[] = [
  { label: "Início", href: "/" },
  { label: "Empresa", href: "/empresa" },
  { label: "Soluções", href: "/solucoes" },
  { label: "Fábricas", href: "/fabricas" },
  { label: "Equipamentos", href: "/equipamentos" },
  { label: "Projetos", href: "/projetos" },
  { label: "Conteúdos", href: "/conteudos" },
  { label: "Contato", href: "/contato" },
];

export function PublicSiteShell({
  themeKey = "industrial-default",
  themeCssVars,
  brandName,
  baseOrigin,
  basePath = "",
  contactEmail,
  contactPhone,
  whatsappHref: explicitWhatsappHref,
  logoUrl,
  darkLogoUrl,
  address,
  tagline,
  socialLinks,
  menuItems,
  footerMenuItems,
  children,
}: {
  themeKey?: ThemeKey;
  themeCssVars?: Record<string, string>;
  brandName: string;
  baseOrigin: string;
  basePath?: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  whatsappHref?: string | null;
  logoUrl?: string | null;
  darkLogoUrl?: string | null;
  address?: string | null;
  tagline?: string | null;
  socialLinks?: Record<string, string>;
  menuItems: readonly PublicMenuItem[];
  footerMenuItems?: readonly PublicMenuItem[];
  children: ReactNode;
}) {
  const isAqua = themeKey === "aqua-clean";
  const rawNavItems =
    menuItems.length > 0
      ? menuItems
      : FALLBACK_NAV.map((m, i) => ({
          id: `fallback-${i}`,
          parentId: null,
          label: m.label,
          href: m.href,
          openInNewTab: false,
        }));

  const childrenByParent = new Map<string, PublicMenuItem[]>();
  const rootNavItems: PublicMenuItem[] = [];
  for (const item of rawNavItems) {
    if (item.parentId) {
      const list = childrenByParent.get(item.parentId) ?? [];
      list.push(item);
      childrenByParent.set(item.parentId, list);
    } else {
      rootNavItems.push(item);
    }
  }

  const navLinks = rootNavItems.map((m) => ({
    label: m.label,
    href: withBasePath(basePath, m.href),
    openInNewTab: m.openInNewTab,
    children: (childrenByParent.get(m.id) ?? []).map((c) => ({
      label: c.label,
      href: withBasePath(basePath, c.href),
      openInNewTab: c.openInNewTab,
    })),
  }));

  const footerLinks =
    footerMenuItems && footerMenuItems.length > 0
      ? footerMenuItems.map((m) => ({
          label: m.label,
          href: withBasePath(basePath, m.href),
          openInNewTab: m.openInNewTab,
        }))
      : navLinks.slice(0, 6);

  const phoneDigits = contactPhone?.replace(/\D+/g, "") ?? "";
  const homeHref = withBasePath(basePath, "/");
  const contactHref = withBasePath(basePath, isAqua ? "/sobre-contato#orcamento" : "/contato");
  const siteUrl = `${baseOrigin}${basePath}`;
  const whatsappHref =
    explicitWhatsappHref ??
    (phoneDigits.length >= 10
      ? `https://wa.me/${phoneDigits.length <= 11 ? `55${phoneDigits}` : phoneDigits}`
      : isAqua
        ? null
        : contactHref);
  const resolvedLogo = logoUrl || null;
  const resolvedDarkLogo = darkLogoUrl || resolvedLogo;

  const cssVarStyle = themeCssVars as CSSProperties | undefined;

  if (isAqua) {
    return (
      <div
        data-theme="aqua-clean"
        style={cssVarStyle}
        className="flex min-h-screen flex-col bg-[var(--theme-surface,#FFFFFF)] text-[var(--theme-on-surface,#0B2D6B)] font-sans selection:bg-[var(--theme-primary-container,#E6F4FF)] selection:text-[var(--theme-on-primary-container,#0B2D6B)]"
      >
        <JsonLdScript
          data={buildOrganizationJsonLd({
            name: brandName,
            url: siteUrl,
            email: contactEmail,
            phone: contactPhone,
          })}
        />
        <JsonLdScript data={buildWebSiteJsonLd({ name: brandName, url: siteUrl })} />

        <header className="sticky top-0 z-30 border-b border-[var(--theme-outline-subtle,#DCE2F3)] bg-[var(--theme-surface,#FFFFFF)]">
          <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
            <Link
              href={homeHref}
              className="flex shrink-0 items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-action,#005BC0)]"
              aria-label={`${brandName} — Página inicial`}
            >
              {resolvedLogo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={resolvedLogo} alt={brandName} className="h-11 w-auto object-contain" />
              ) : (
                <span className="font-display text-xl font-bold text-[var(--theme-on-surface,#0B2D6B)]">
                  {brandName}
                </span>
              )}
            </Link>

            <nav aria-label="Navegação principal" className="hidden items-center gap-6 lg:flex">
              {navLinks.map((item, idx) =>
                item.openInNewTab ? (
                  <a
                    key={`${item.href}-${idx}`}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[15px] font-semibold text-[var(--theme-text-secondary,#404754)] transition-colors duration-150 hover:text-[var(--theme-action,#005BC0)]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={`${item.href}-${idx}`}
                    href={item.href}
                    className={`text-[15px] font-semibold transition-colors duration-150 hover:text-[var(--theme-action,#005BC0)] ${
                      idx === 0
                        ? "text-[var(--theme-on-surface,#0B2D6B)]"
                        : "text-[var(--theme-text-secondary,#404754)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                ),
              )}
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href={contactHref}
                className="hidden items-center justify-center rounded-lg bg-[var(--theme-action,#005BC0)] px-6 py-3 text-[15px] font-semibold text-[var(--theme-on-action,#FFFFFF)] transition-colors duration-150 hover:bg-[var(--theme-primary,#0B2D6B)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-action,#005BC0)] focus-visible:ring-offset-2 sm:inline-flex"
              >
                Solicitar orçamento
              </Link>
              <MobileNav items={navLinks} contactHref={contactHref} themeKey={themeKey} />
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-[var(--theme-primary,#0B2D6B)] pb-24 pt-12 text-[var(--theme-on-primary,#FFFFFF)]">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 md:grid-cols-12 md:px-6">
            <div className="flex flex-col gap-4 md:col-span-5">
              <div className="flex items-center gap-2">
                {resolvedDarkLogo ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={resolvedDarkLogo}
                    alt={`${brandName} — Versão Fundo Escuro`}
                    className="h-10 w-auto object-contain"
                  />
                ) : (
                  <span className="font-display text-2xl font-bold text-white">{brandName}</span>
                )}
              </div>
              <p className="max-w-sm text-sm leading-5 text-white/80">
                {tagline ||
                  "Água de qualidade para todos os espaços. Mais de 10 anos atendendo escolas, igrejas, empresas e residências em Goiás e em todo o Brasil."}
              </p>
            </div>

            <div className="flex flex-col gap-2 md:col-span-3">
              <h3 className="text-base font-semibold text-white">Navegação</h3>
              <ul className="flex flex-col gap-1.5 text-sm text-white/80">
                {footerLinks.map((item, idx) => (
                  <li key={`${item.href}-foot-${idx}`}>
                    {item.openInNewTab ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-white"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link href={item.href} className="hover:text-white">
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2 md:col-span-4">
              <h3 className="text-base font-semibold text-white">Atendimento e Sede</h3>
              <p className="text-sm text-white/80">
                {address || "Trindade, Goiás — Despacho para todo o Brasil"}
              </p>
              {contactEmail ? (
                <p className="text-sm text-white/80">E-mail: {contactEmail}</p>
              ) : null}
              {contactPhone ? (
                <p className="text-sm text-white/80">Telefone / WhatsApp: {contactPhone}</p>
              ) : (
                <p className="text-sm text-white/70">
                  WhatsApp e telefone configuráveis no painel do projeto.
                </p>
              )}
            </div>
          </div>

          <div className="mx-auto mt-8 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-white/15 px-4 pt-6 text-sm text-white/70 sm:flex-row md:px-6">
            <p>© {brandName}. Todos os direitos reservados.</p>
            <p>Qualidade, bem-estar e água sempre ao seu alcance.</p>
          </div>
        </footer>

        <FloatingWhatsappButton whatsappHref={whatsappHref} brandName={brandName} />
      </div>
    );
  }

  return (
    <div
      data-theme={themeKey}
      style={cssVarStyle}
      className="flex min-h-screen flex-col bg-[var(--theme-surface,#FFFFFF)] text-[var(--theme-on-surface,#241F21)] font-sans"
    >
      <JsonLdScript
        data={buildOrganizationJsonLd({
          name: brandName,
          url: siteUrl,
          email: contactEmail,
          phone: contactPhone,
        })}
      />
      <JsonLdScript data={buildWebSiteJsonLd({ name: brandName, url: siteUrl })} />

      <header className="sticky top-0 z-40 border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)]">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 lg:px-6">
          <Link href={homeHref} className="flex shrink-0 items-center" aria-label={brandName}>
            {resolvedLogo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={resolvedLogo}
                alt={brandName}
                className="h-10 w-auto object-contain md:h-11"
              />
            ) : (
              <span className="font-display text-2xl font-bold uppercase tracking-tight text-[var(--theme-on-surface,#241F21)]">
                {brandName}
              </span>
            )}
          </Link>

          <nav aria-label="Navegação principal" className="hidden items-center gap-6 lg:flex">
            {navLinks.map((item, idx) =>
              item.children.length > 0 ? (
                <div key={`${item.href}-${idx}`} className="group relative">
                  {item.openInNewTab ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors duration-150 hover:text-[var(--theme-action,#A34C00)]"
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px]" aria-hidden="true">
                        ▾
                      </span>
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors duration-150 hover:text-[var(--theme-action,#A34C00)]"
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px]" aria-hidden="true">
                        ▾
                      </span>
                    </Link>
                  )}
                  <div className="invisible absolute left-0 top-full z-50 min-w-[200px] pt-2 opacity-0 transition-all group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <div className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] py-1.5 shadow-lg">
                      {item.children.map((child, cIdx) =>
                        child.openInNewTab ? (
                          <a
                            key={`${child.href}-${cIdx}`}
                            href={child.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)] hover:text-[var(--theme-action,#A34C00)]"
                          >
                            {child.label}
                          </a>
                        ) : (
                          <Link
                            key={`${child.href}-${cIdx}`}
                            href={child.href}
                            className="block px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)] hover:text-[var(--theme-action,#A34C00)]"
                          >
                            {child.label}
                          </Link>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              ) : item.openInNewTab ? (
                <a
                  key={`${item.href}-${idx}`}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1 text-sm font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors duration-150 hover:text-[var(--theme-action,#A34C00)]"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={`${item.href}-${idx}`}
                  href={item.href}
                  className="py-1 text-sm font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors duration-150 hover:text-[var(--theme-action,#A34C00)]"
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {whatsappHref?.startsWith("https://") ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] px-4 py-2 text-sm font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
              >
                WhatsApp
              </a>
            ) : null}
            <Link
              href={contactHref}
              className="inline-flex items-center justify-center rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)] px-5 py-2 text-sm font-semibold text-[var(--theme-on-action,#241F21)] transition-opacity hover:opacity-90"
            >
              Solicitar Orçamento
            </Link>
          </div>

          <MobileNav items={navLinks} contactHref={contactHref} />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#3E3739] bg-[var(--theme-primary,#241F21)] px-4 py-14 text-[var(--theme-on-primary,#FFFFFF)] lg:px-6">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <p className="font-display text-2xl font-bold uppercase tracking-tight text-white">
              {brandName}
            </p>
            <p className="max-w-md text-sm leading-relaxed text-[#B8B5B7]">
              {tagline ||
                "Engenharia, fabricação de equipamentos industriais e sistemas completos sob medida."}
            </p>
            {socialLinks && Object.keys(socialLinks).length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {(
                  [
                    { key: "instagram", label: "Instagram" },
                    { key: "linkedin", label: "LinkedIn" },
                    { key: "youtube", label: "YouTube" },
                    { key: "facebook", label: "Facebook" },
                  ] as const
                )
                  .filter((item) => Boolean(socialLinks[item.key]))
                  .map((item) => (
                    <a
                      key={item.key}
                      href={socialLinks[item.key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded border border-white/20 px-2.5 py-1 text-xs font-semibold text-white/80 transition-colors hover:border-[var(--theme-action,#F58321)] hover:text-white"
                    >
                      {item.label} ↗
                    </a>
                  ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-2 text-sm md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
              Navegação
            </p>
            <ul className="space-y-1.5 text-white/75">
              {footerLinks.map((item, idx) => (
                <li key={`${item.href}-foot-${idx}`}>
                  {item.openInNewTab ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link href={item.href} className="hover:text-white">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 text-sm text-white/75 md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
              Atendimento Técnico
            </p>
            <p>E-mail: {contactEmail || "Pendente de definição no painel"}</p>
            <p>Telefone: {contactPhone || "Pendente de definição no painel"}</p>
            <p>Endereço: {address || "Pendente de definição no painel"}</p>
            <Link
              href={contactHref}
              className="mt-3 inline-block rounded bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--theme-on-action,#241F21)] hover:opacity-90"
            >
              Falar com Engenharia
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

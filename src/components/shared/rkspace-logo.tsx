import { useId } from "react";

interface RkSpaceLogoProps {
  variant?: "light" | "dark";
  brandName?: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  subtitle?: string | null;
}

const MARK_SIZE_CLASSES = {
  sm: "h-7 w-7",
  md: "h-9 w-9",
  lg: "h-11 w-11",
} as const;

const WORDMARK_SIZE_CLASSES = {
  sm: "text-lg",
  md: "text-xl",
  lg: "text-2xl",
} as const;

const DEFAULT_SVG_PATHS = new Set([
  "/brand/rkspace-logo.svg",
  "/brand/rkspace-logo-dark.svg",
  "/brand/rkspace-mark.svg",
  "/brand/rkspace-icon.svg",
]);

/**
 * Renders the geometric RK monogram SVG faithfully derived from the official RKSpace mark.
 */
export function RkSpaceMark({
  className = "h-9 w-9",
  variant = "light",
}: {
  className?: string;
  variant?: "light" | "dark";
}) {
  const uid = useId().replace(/:/g, "");
  const isDark = variant === "dark";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id={`${uid}-pillar`}
          x1="18"
          y1="14"
          x2="48"
          y2="106"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isDark ? "#22C6D8" : "#00B4FF"} />
          <stop offset="52%" stopColor={isDark ? "#3B82F6" : "#2563EB"} />
          <stop offset="100%" stopColor={isDark ? "#6657E8" : "#4338CA"} />
        </linearGradient>
        <linearGradient
          id={`${uid}-arch`}
          x1="14"
          y1="14"
          x2="72"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isDark ? "#22C6D8" : "#00C4FF"} />
          <stop offset="55%" stopColor={isDark ? "#2563EB" : "#1D63F0"} />
          <stop offset="100%" stopColor={isDark ? "#3B82F6" : "#2563EB"} />
        </linearGradient>
        <linearGradient
          id={`${uid}-arm`}
          x1="42"
          y1="84"
          x2="108"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isDark ? "#2563EB" : "#1D4ED8"} />
          <stop offset="55%" stopColor={isDark ? "#3B82F6" : "#2563EB"} />
          <stop offset="100%" stopColor={isDark ? "#22C6D8" : "#00A6FF"} />
        </linearGradient>
        <linearGradient
          id={`${uid}-rleg`}
          x1="34"
          y1="74"
          x2="74"
          y2="106"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isDark ? "#22C6D8" : "#00B4FF"} />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient
          id={`${uid}-kleg`}
          x1="56"
          y1="62"
          x2="108"
          y2="106"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isDark ? "#3B82F6" : "#2563EB"} />
          <stop offset="55%" stopColor="#6657E8" />
          <stop offset="100%" stopColor={isDark ? "#8B5CF6" : "#7C3AED"} />
        </linearGradient>
        <linearGradient
          id={`${uid}-grid`}
          x1="38"
          y1="32"
          x2="58"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#22C6D8" />
          <stop offset="100%" stopColor={isDark ? "#22C6D8" : "#0088FF"} />
        </linearGradient>
      </defs>

      <path
        d="M57 62L75 56L108 99C110.2 102 108.1 106 104.3 106H88.5C86.2 106 84.1 104.9 82.7 103.1L57 68V62Z"
        fill={`url(#${uid}-kleg)`}
      />
      <path
        d="M12 31C12 20.5 20.5 12 31 12H33.5V100C33.5 103.3 30.8 106 27.5 106H18C14.7 106 12 103.3 12 100V31Z"
        fill={`url(#${uid}-pillar)`}
      />
      <path
        d="M12 31C12 20.5 20.5 12 31 12H46.5C64 12 75 22 75 37.5C75 48.5 69 57.5 59.5 62.5L47 68.5L39 55L50 49C54.5 46.7 56.5 42.8 56.5 37.8C56.5 31.8 51.8 27.5 44.5 27.5H27C19.5 27.5 14 33.2 12 40V31Z"
        fill={`url(#${uid}-arch)`}
      />
      <rect x="38" y="34" width="7.8" height="7.8" rx="1.9" fill={`url(#${uid}-grid)`} />
      <rect x="48" y="34" width="7.8" height="7.8" rx="1.9" fill={`url(#${uid}-grid)`} />
      <rect x="38" y="44" width="7.8" height="7.8" rx="1.9" fill={`url(#${uid}-grid)`} />
      <rect x="48" y="44" width="7.8" height="7.8" rx="1.9" fill={`url(#${uid}-grid)`} />
      <path
        d="M36 84L88.5 22.8C90 21.1 92.2 20 94.5 20H104.2C108 20 110 24.5 107.4 27.3L56 86L36 84Z"
        fill={`url(#${uid}-arm)`}
      />
      <path
        d="M33.5 74.5C33.5 71.5 36.9 69.8 39.3 71.5L78 99.2C80.9 101.4 79.3 106 75.7 106H55.5C53.3 106 51.1 105.2 49.4 103.9L35.3 93.8C34.2 92.9 33.5 91.6 33.5 90.2V74.5Z"
        fill={`url(#${uid}-rleg)`}
      />
    </svg>
  );
}

/**
 * Renders the RKSpace brand lockup (or custom platform logo URL when overridden in settings).
 */
export function RkSpaceLogo({
  variant = "light",
  brandName = "RKSpace",
  logoUrl,
  size = "md",
  showWordmark = true,
  subtitle,
}: RkSpaceLogoProps) {
  const effectiveBrand = brandName.trim() || "RKSpace";
  const trimmedUrl = logoUrl?.trim() || "";
  const hasCustomOverride = Boolean(trimmedUrl) && !DEFAULT_SVG_PATHS.has(trimmedUrl);

  if (hasCustomOverride) {
    return (
      <span className="inline-flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={trimmedUrl}
          alt={effectiveBrand}
          className={`${MARK_SIZE_CLASSES[size]} w-auto object-contain`}
        />
        {subtitle ? (
          <span
            className={`text-[10px] font-semibold uppercase tracking-widest ${
              variant === "dark" ? "text-slate-300" : "text-slate-500"
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5">
      <RkSpaceMark className={`${MARK_SIZE_CLASSES[size]} shrink-0`} variant={variant} />
      {showWordmark ? (
        <span className="leading-none">
          <span
            className={`block font-display ${WORDMARK_SIZE_CLASSES[size]} font-extrabold tracking-tight ${
              variant === "dark" ? "text-white" : "text-[var(--theme-on-surface,#11182E)]"
            }`}
          >
            {effectiveBrand}
          </span>
          {subtitle ? (
            <span
              className={`mt-0.5 block text-[10px] font-semibold uppercase tracking-widest ${
                variant === "dark" ? "text-[#22C6D8]" : "text-slate-500"
              }`}
            >
              {subtitle}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="sr-only">{effectiveBrand}</span>
      )}
    </span>
  );
}

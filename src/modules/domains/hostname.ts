const HOSTNAME_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * Normalizes an HTTP Host header into a lowercase hostname without port or trailing dot.
 * Returns null when the input is empty or contains invalid characters.
 */
export function normalizeHostname(rawHost: string | null | undefined): string | null {
  if (!rawHost) {
    return null;
  }

  const trimmed = rawHost.trim().toLowerCase();
  if (!trimmed || /[\s/\\?#@]/.test(trimmed)) {
    return null;
  }

  // Reject IPv6 bracket hosts or multi-colon malformed hosts
  if (trimmed.startsWith("[")) {
    return null;
  }

  const colonIndex = trimmed.indexOf(":");
  const withoutPort = colonIndex === -1 ? trimmed : trimmed.slice(0, colonIndex);
  const portPart = colonIndex === -1 ? null : trimmed.slice(colonIndex + 1);

  if (portPart !== null && !/^\d{1,5}$/.test(portPart)) {
    return null;
  }

  const host = withoutPort.endsWith(".") ? withoutPort.slice(0, -1) : withoutPort;
  if (!host || host.length > 253) {
    return null;
  }

  const labels = host.split(".");
  if (labels.some((label) => !HOSTNAME_LABEL_REGEX.test(label))) {
    return null;
  }

  return host;
}

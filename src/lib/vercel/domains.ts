import { getServerEnv } from "@/lib/env";
import { AppDomainError } from "@/lib/http/route-errors";

export interface DnsRecordInstruction {
  type: "A" | "CNAME" | "TXT";
  name: string;
  value: string;
  purpose: "routing" | "verification";
}

export interface VercelDomainStatusResult {
  provider: "mock" | "vercel";
  verified: boolean;
  misconfigured: boolean;
  dnsRecords: DnsRecordInstruction[];
  checkedAt: string;
  message?: string;
}

const TWO_LEVEL_PUBLIC_SUFFIXES = new Set([
  "com.br",
  "ind.br",
  "net.br",
  "org.br",
  "edu.br",
  "gov.br",
  "eng.br",
  "adv.br",
  "emp.br",
  "srv.br",
  "tec.br",
  "art.br",
  "med.br",
  "arq.br",
  "pro.br",
  "inf.br",
  "agr.br",
  "eco.br",
  "tur.br",
  "log.br",
  "co.uk",
  "com.au",
  "com.ar",
  "com.mx",
]);

function splitDomainLabels(hostname: string): { isApex: boolean; subdomainLabel: string } {
  const clean = hostname.trim().toLowerCase();
  const labels = clean.split(".").filter(Boolean);
  if (labels.length <= 2) {
    return { isApex: true, subdomainLabel: "@" };
  }

  const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
  if (TWO_LEVEL_PUBLIC_SUFFIXES.has(lastTwo)) {
    if (labels.length <= 3) {
      return { isApex: true, subdomainLabel: "@" };
    }
    return { isApex: false, subdomainLabel: labels.slice(0, labels.length - 3).join(".") };
  }

  return { isApex: false, subdomainLabel: labels.slice(0, labels.length - 2).join(".") };
}

/**
 * Returns true if the hostname is an apex/root domain (e.g. empresa.com.br or empresa.com).
 */
export function isApexHostname(hostname: string): boolean {
  return splitDomainLabels(hostname).isApex;
}

/**
 * Generates standard Vercel DNS instructions (A for apex, CNAME for subdomains like www).
 */
export function buildDefaultDnsRecords(hostname: string): DnsRecordInstruction[] {
  const { isApex, subdomainLabel } = splitDomainLabels(hostname);
  if (isApex) {
    return [
      {
        type: "A",
        name: "@",
        value: "76.76.21.21",
        purpose: "routing",
      },
    ];
  }

  return [
    {
      type: "CNAME",
      name: subdomainLabel,
      value: "cname.vercel-dns.com",
      purpose: "routing",
    },
  ];
}

function getVercelLiveConfig() {
  const env = getServerEnv();
  if (env.VERCEL_DOMAINS_MODE !== "live") {
    return null;
  }

  if (!env.VERCEL_API_TOKEN || !env.VERCEL_PROJECT_ID) {
    throw new AppDomainError(
      "VERCEL_CONFIG_MISSING",
      "VERCEL_API_TOKEN e VERCEL_PROJECT_ID são obrigatórios quando VERCEL_DOMAINS_MODE=live.",
      500,
    );
  }

  return {
    token: env.VERCEL_API_TOKEN,
    projectId: env.VERCEL_PROJECT_ID,
    teamId: env.VERCEL_TEAM_ID ?? null,
  };
}

function teamQuery(teamId: string | null): string {
  return teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
}

async function vercelRequest(
  path: string,
  token: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const response = await fetch(`https://api.vercel.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(10_000),
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: response.ok, status: response.status, data };
}

interface VercelVerificationItem {
  type?: string;
  domain?: string;
  value?: string;
}

function buildDnsRecordsFromVercelResponses(
  hostname: string,
  configData: Record<string, unknown>,
  verificationRaw: unknown,
): DnsRecordInstruction[] {
  const { isApex, subdomainLabel } = splitDomainLabels(hostname);
  const records: DnsRecordInstruction[] = [];

  if (isApex) {
    const recIpv4 = Array.isArray(configData.recommendedIPv4)
      ? (configData.recommendedIPv4 as Array<{ rank?: number; value?: string[] }>)
      : [];
    const preferredIp = recIpv4[0]?.value?.[0] ?? "76.76.21.21";
    records.push({
      type: "A",
      name: "@",
      value: preferredIp,
      purpose: "routing",
    });
  } else {
    const recCname = Array.isArray(configData.recommendedCNAME)
      ? (configData.recommendedCNAME as Array<{ rank?: number; value?: string }>)
      : [];
    const preferredCname = recCname[0]?.value?.replace(/\.$/, "") || "cname.vercel-dns.com";
    records.push({
      type: "CNAME",
      name: subdomainLabel,
      value: preferredCname,
      purpose: "routing",
    });
  }

  if (Array.isArray(verificationRaw)) {
    for (const item of verificationRaw as VercelVerificationItem[]) {
      const recType = item.type?.toUpperCase();
      if (
        (recType === "TXT" || recType === "CNAME" || recType === "A") &&
        item.domain &&
        item.value
      ) {
        records.push({
          type: recType,
          name: item.domain,
          value: item.value,
          purpose: "verification",
        });
      }
    }
  }

  return records;
}

/**
 * Registers a custom hostname in Vercel (or simulates registration in mock mode).
 */
export async function registerDomainInVercel(
  hostname: string,
  options?: { redirectToHostname?: string | null },
): Promise<VercelDomainStatusResult> {
  const now = new Date().toISOString();
  const live = getVercelLiveConfig();

  if (!live) {
    return {
      provider: "mock",
      verified: false,
      misconfigured: true,
      dnsRecords: buildDefaultDnsRecords(hostname),
      checkedAt: now,
      message: "Modo simulado ativo (Local/Homologação). Clique em Verificar DNS para simular.",
    };
  }

  const qs = teamQuery(live.teamId);
  const addRes = await vercelRequest(
    `/v10/projects/${encodeURIComponent(live.projectId)}/domains${qs}`,
    live.token,
    {
      method: "POST",
      body: JSON.stringify({
        name: hostname,
        ...(options?.redirectToHostname
          ? { redirect: options.redirectToHostname, redirectStatusCode: 308 }
          : {}),
      }),
    },
  );

  let domainData = addRes.data;
  if (!addRes.ok) {
    if (addRes.status === 409) {
      const existing = await vercelRequest(
        `/v9/projects/${encodeURIComponent(live.projectId)}/domains/${encodeURIComponent(hostname)}${qs}`,
        live.token,
        { method: "GET" },
      );
      if (!existing.ok) {
        throw new AppDomainError(
          "VERCEL_DOMAIN_CONFLICT",
          "Este domínio já está vinculado a outro projeto na Vercel.",
          409,
        );
      }
      domainData = existing.data;
    } else {
      const errMsg =
        (addRes.data.error as { message?: string } | undefined)?.message ??
        "Falha ao registrar domínio na Vercel.";
      throw new AppDomainError("VERCEL_API_ERROR", errMsg, 502);
    }
  }

  const configRes = await vercelRequest(
    `/v6/domains/${encodeURIComponent(hostname)}/config${qs}`,
    live.token,
    { method: "GET" },
  );

  const misconfigured = configRes.ok ? Boolean(configRes.data.misconfigured) : true;
  const verified = Boolean(domainData.verified) && !misconfigured;
  const dnsRecords = buildDnsRecordsFromVercelResponses(
    hostname,
    configRes.ok ? configRes.data : {},
    domainData.verification,
  );

  return {
    provider: "vercel",
    verified,
    misconfigured,
    dnsRecords,
    checkedAt: now,
    message: verified
      ? "Domínio verificado e ativo na Vercel."
      : "Configure os registros DNS abaixo no Registro.br e clique em Verificar DNS.",
  };
}

/**
 * Checks domain DNS propagation and ownership verification in Vercel (or mock mode).
 */
export async function verifyDomainInVercel(hostname: string): Promise<VercelDomainStatusResult> {
  const now = new Date().toISOString();
  const live = getVercelLiveConfig();

  if (!live) {
    return {
      provider: "mock",
      verified: true,
      misconfigured: false,
      dnsRecords: buildDefaultDnsRecords(hostname),
      checkedAt: now,
      message: "DNS verificado (modo simulado Local/Homologação).",
    };
  }

  const qs = teamQuery(live.teamId);
  const [verifyRes, configRes] = await Promise.all([
    vercelRequest(
      `/v9/projects/${encodeURIComponent(live.projectId)}/domains/${encodeURIComponent(hostname)}/verify${qs}`,
      live.token,
      { method: "POST" },
    ),
    vercelRequest(`/v6/domains/${encodeURIComponent(hostname)}/config${qs}`, live.token, {
      method: "GET",
    }),
  ]);

  if (!verifyRes.ok) {
    const errMsg =
      (verifyRes.data.error as { message?: string } | undefined)?.message ??
      "Falha ao verificar domínio na Vercel.";
    throw new AppDomainError("VERCEL_API_ERROR", errMsg, 502);
  }

  const misconfigured = configRes.ok ? Boolean(configRes.data.misconfigured) : true;
  const verified = Boolean(verifyRes.data.verified) && !misconfigured;
  const dnsRecords = buildDnsRecordsFromVercelResponses(
    hostname,
    configRes.ok ? configRes.data : {},
    verifyRes.data.verification,
  );

  return {
    provider: "vercel",
    verified,
    misconfigured,
    dnsRecords,
    checkedAt: now,
    message: verified
      ? "DNS propagado e SSL provisionado automaticamente pela Vercel."
      : "Aguardando propagação DNS no Registro.br. Confira os registros abaixo.",
  };
}

/**
 * Removes a domain from the Vercel project (no-op in mock mode or if already absent).
 */
export async function removeDomainFromVercel(hostname: string): Promise<void> {
  const live = getVercelLiveConfig();
  if (!live) {
    return;
  }

  const qs = teamQuery(live.teamId);
  const res = await vercelRequest(
    `/v9/projects/${encodeURIComponent(live.projectId)}/domains/${encodeURIComponent(hostname)}${qs}`,
    live.token,
    { method: "DELETE" },
  );

  if (!res.ok && res.status !== 404) {
    const errMsg =
      (res.data.error as { message?: string } | undefined)?.message ??
      "Falha ao remover domínio da Vercel.";
    throw new AppDomainError("VERCEL_API_ERROR", errMsg, 502);
  }
}

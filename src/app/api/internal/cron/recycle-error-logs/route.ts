import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { handleRouteError } from "@/lib/http/route-errors";
import { recycleErrorLogs } from "@/modules/error-logs/service";
import { getPlatformSettings } from "@/modules/platform/service";

function verifyBearerToken(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const provided = authHeader.slice("Bearer ".length).trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(expectedSecret);
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

async function handleCronRecycle(request: Request) {
  try {
    const env = getServerEnv();
    if (!env.CRON_SECRET) {
      return NextResponse.json(
        { error: { code: "CRON_NOT_CONFIGURED", message: "CRON_SECRET não configurado." } },
        { status: 503 },
      );
    }

    const authHeader = request.headers.get("authorization");
    if (!verifyBearerToken(authHeader, env.CRON_SECRET)) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Token de cron inválido." } },
        { status: 401 },
      );
    }

    const platform = await getPlatformSettings();
    if (!platform.errorLogAutoRecycleEnabled) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: "Auto-reciclagem desabilitada nas configurações da plataforma.",
      });
    }

    const result = await recycleErrorLogs({
      mode: "retention",
      olderThanDays: platform.errorLogRetentionDays,
      maxRows: platform.errorLogMaxRows,
    });

    return NextResponse.json({ ok: true, skipped: false, ...result });
  } catch (error) {
    return handleRouteError(error, {
      source: "cron",
      path: "/api/internal/cron/recycle-error-logs",
      method: request.method,
    });
  }
}

export async function POST(request: Request) {
  return handleCronRecycle(request);
}

export async function GET(request: Request) {
  return handleCronRecycle(request);
}

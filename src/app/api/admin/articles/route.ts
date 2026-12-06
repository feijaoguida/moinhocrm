import { ContentStatus } from "@prisma/client";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createArticle, listArticles } from "@/modules/content/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission("pages.read");
    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status");
    const limitParam = Number(url.searchParams.get("limit") ?? "50");

    const status =
      statusParam && Object.values(ContentStatus).includes(statusParam as ContentStatus)
        ? (statusParam as ContentStatus)
        : undefined;

    const cursor = url.searchParams.get("cursor") ?? undefined;
    const limit = Number.isFinite(limitParam) ? limitParam : 50;

    const articles = await listArticles(ctx.tenantId, {
      status,
      limit,
      cursor,
    });
    const nextCursor =
      articles.length === limit ? (articles[articles.length - 1]?.id ?? null) : null;

    return okJson({ articles, nextCursor }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("articles.manage");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const article = await createArticle(ctx, body as never, getClientIp(request));
    return okJson({ article }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

import { ErrorLogLevel } from "@prisma/client";
import { AppDomainError, ForbiddenError, UnauthorizedError } from "@/lib/http/errors";
import { errorJson } from "@/lib/http/responses";
import { recordSystemError } from "@/modules/error-logs/service";

export { AppDomainError };

export interface RouteErrorContext {
  source?: string;
  path?: string;
  method?: string;
  tenantId?: string | null;
  userId?: string | null;
}

/**
 * Maps known authorization and domain errors into safe JSON HTTP responses
 * and records unexpected 500 failures in SystemErrorLog.
 */
export function handleRouteError(error: unknown, context?: RouteErrorContext) {
  if (error instanceof UnauthorizedError) {
    return errorJson("UNAUTHORIZED", error.message, 401);
  }
  if (error instanceof ForbiddenError) {
    return errorJson("FORBIDDEN", error.message, 403);
  }
  if (error instanceof AppDomainError) {
    return errorJson(error.code, error.message, error.statusCode);
  }

  void recordSystemError({
    level: ErrorLogLevel.ERROR,
    source: context?.source ?? "api",
    code: "INTERNAL_ERROR",
    path: context?.path ?? null,
    method: context?.method ?? null,
    statusCode: 500,
    tenantId: context?.tenantId ?? null,
    userId: context?.userId ?? null,
    error,
  });

  return errorJson("INTERNAL_ERROR", "Ocorreu um erro interno ao processar a solicitação.", 500);
}

import { AppDomainError, ForbiddenError, UnauthorizedError } from "@/lib/http/errors";
import { errorJson } from "@/lib/http/responses";

export { AppDomainError };

/**
 * Maps known authorization and domain errors into safe JSON HTTP responses.
 */
export function handleRouteError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return errorJson("UNAUTHORIZED", error.message, 401);
  }
  if (error instanceof ForbiddenError) {
    return errorJson("FORBIDDEN", error.message, 403);
  }
  if (error instanceof AppDomainError) {
    return errorJson(error.code, error.message, error.statusCode);
  }

  return errorJson("INTERNAL_ERROR", "Ocorreu um erro interno ao processar a solicitação.", 500);
}

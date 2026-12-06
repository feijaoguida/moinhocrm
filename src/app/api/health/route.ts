import { APP_SLUG } from "@/lib/app-info";
import { okJson } from "@/lib/http/responses";

/**
 * Health check endpoint for runtime readiness verification.
 */
export async function GET() {
  return okJson(
    {
      status: "ok",
      app: APP_SLUG,
      timestamp: new Date().toISOString(),
    },
    200,
    {
      "Cache-Control": "no-store",
    },
  );
}

import { NextResponse } from "next/server";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

/**
 * Returns a JSON success response with explicit status and optional headers.
 */
export function okJson<T>(data: T, status = 200, headers?: HeadersInit): NextResponse<T> {
  return NextResponse.json(data, { status, headers });
}

/**
 * Returns a standardized JSON error response without leaking internal details.
 */
export function errorJson(code: string, message: string, status = 400): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

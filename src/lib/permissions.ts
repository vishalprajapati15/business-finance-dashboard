import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "@/lib/auth";
import type { UserRole } from "@/models/User";
import mongoose from "mongoose";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * Loads + validates the session for an API route. Throws ApiError(401) if
 * there is no valid session, or ApiError(403) if the session's role is not
 * in `allowedRoles` (when provided). Every protected route must call this -
 * never rely on the client having hidden a button or link.
 */
export async function requireSession(allowedRoles?: UserRole[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new ApiError("Not authenticated.", 401);
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    throw new ApiError("You do not have permission to perform this action.", 403);
  }
  return session;
}

/** Ensures a resource's shopId matches the session's shopId. Prevents cross-shop access via ID manipulation. */
export function assertSameShop(session: SessionPayload, resourceShopId: string) {
  if (session.shopId !== resourceShopId.toString()) {
    throw new ApiError("Resource not found.", 404);
  }
}

export function assertValidObjectId(value: string, label = "ID"): void {
  if (!mongoose.isValidObjectId(value)) {
    throw new ApiError(`Invalid ${label}.`, 400);
  }
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof SyntaxError) {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }
  if (err instanceof Error && err.name === "EnvironmentConfigError") {
    return NextResponse.json({ error: "Server configuration error." }, { status: 503 });
  }
  if (err instanceof mongoose.Error.CastError) {
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }
  if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
    return NextResponse.json({ error: "A record with this value already exists." }, { status: 409 });
  }
  console.error(err);
  return NextResponse.json({ error: "Internal server error." }, { status: 500 });
}

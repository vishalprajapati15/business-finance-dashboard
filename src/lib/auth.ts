import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { UserRole } from "@/models/User";

export const SESSION_COOKIE_NAME = "cafe_session";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("Missing JWT_SECRET environment variable.");
  }

  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  shopId: string;
  role: UserRole;
  name: string;
  mobile: string;
  username?: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function comparePassword(
  plain: string,
  hashed: string
): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}

export async function signSession(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());

    if (
      typeof payload.userId === "string" &&
      typeof payload.shopId === "string" &&
      (payload.role === "owner" || payload.role === "partner" || payload.role === "worker") &&
      typeof payload.name === "string" &&
      typeof payload.mobile === "string"
    ) {
      return {
        userId: payload.userId,
        shopId: payload.shopId,
        role: payload.role,
        name: payload.name,
        mobile: payload.mobile,
        ...(typeof payload.username === "string" ? { username: payload.username } : {}),
      };
    }

    return null;
  } catch {
    return null;
  }
}

// Memoized per-request via React cache() to avoid duplicate cookie/JWT verification.
export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) return null;

  return verifySessionToken(token);
});

/**
 * Server-component guard for role-specific layouts and pages.
 * Unauthenticated users go to /login; users with a different role are
 * redirected to their own dashboard so no role can ever access another's pages.
 */
export async function requirePageRole(allowedRole: UserRole): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== allowedRole) {
    redirect(`/${session.role}/dashboard`);
  }
  return session;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

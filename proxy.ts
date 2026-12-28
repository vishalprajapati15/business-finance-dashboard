import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "bytebahi_session";

const ROLE_PREFIX: Record<string, string> = {
  owner: "/owner",
  partner: "/partner",
  worker: "/worker",
};

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("Invalid JWT_SECRET configuration.");
  }

  return new TextEncoder().encode(secret);
}

function matchesRolePrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAuthPage = pathname === "/login" || pathname === "/register" || pathname === "/forgot-password";

  const isProtected =
    matchesRolePrefix(pathname, "/owner") ||
    matchesRolePrefix(pathname, "/partner") ||
    matchesRolePrefix(pathname, "/worker");

  if (!isProtected && !isAuthPage) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return isProtected
      ? NextResponse.redirect(new URL("/login", req.url))
      : NextResponse.next();
  }

  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    const role = typeof payload.role === "string" ? payload.role : "";
    const userId = typeof payload.userId === "string" ? payload.userId : "";
    const shopId = typeof payload.shopId === "string" ? payload.shopId : "";

    const expectedPrefix = ROLE_PREFIX[role];
    if (!expectedPrefix || !userId || !shopId) {
      const res = NextResponse.redirect(new URL("/login", req.url));
      res.cookies.delete(SESSION_COOKIE_NAME);
      return res;
    }

    // Already authenticated users visiting /login or /register go to their dashboard.
    if (isAuthPage) {
      return NextResponse.redirect(new URL(`${expectedPrefix}/dashboard`, req.url));
    }

    // Enforce strict role isolation across /owner, /partner, and /worker routes.
    if (!matchesRolePrefix(pathname, expectedPrefix)) {
      return NextResponse.redirect(new URL(`${expectedPrefix}/dashboard`, req.url));
    }

    return NextResponse.next();
  } catch {
    const res = isProtected
      ? NextResponse.redirect(new URL("/login", req.url))
      : NextResponse.next();
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }
}

export const config = {
  matcher: [
    "/owner",
    "/owner/:path*",
    "/partner",
    "/partner/:path*",
    "/worker",
    "/worker/:path*",
    "/login",
    "/register",
    "/forgot-password",
  ],
};

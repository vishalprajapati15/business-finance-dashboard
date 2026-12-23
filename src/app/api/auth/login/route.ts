import { NextRequest, NextResponse } from "next/server";
import { cookies, headers } from "next/headers";

import dbConnect from "@/lib/mongodb";
import User from "@/models/User";

import { loginSchema } from "@/lib/validations/auth";

import {
  comparePassword,
  signSession,
  sessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

import { handleApiError, ApiError } from "@/lib/permissions";
import { checkLoginRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    const { identifier, password } = parsed.data;

    const normalizedIdentifier = identifier.trim().toLowerCase();

    const headerStore = await headers();

    const ip = headerStore.get("x-forwarded-for") ?? "unknown";

    const rateLimitKey = `${ip}:${normalizedIdentifier}`;

    const rl = checkLoginRateLimit(rateLimitKey);

    if (!rl.allowed) {
      throw new ApiError(
        `Too many login attempts. Try again in ${rl.retryAfterSeconds} seconds.`,
        429
      );
    }

    await dbConnect();

    // Admin logs in using mobile number.
    // Partner and worker log in using username.

    const user = await User.findOne({
      $or: [
        {
          mobile: identifier.trim(),
          role: "owner",
        },
        {
          username: normalizedIdentifier,
          role: { $in: ["partner", "worker"] },
        },
      ],
    }).select("+password");

    if (!user) {
      throw new ApiError("Invalid login details or password.", 401);
    }

    if (!user.isActive) {
      throw new ApiError(
        "This account has been deactivated. Contact your shop owner.",
        403
      );
    }

    const valid = await comparePassword(password, user.password);

    if (!valid) {
      throw new ApiError("Invalid login details or password.", 401);
    }

    const token = await signSession({
      userId: user._id.toString(),
      shopId: user.shopId.toString(),
      role: user.role,
      name: user.name,
      mobile: user.mobile,
      username: user.username ?? user.mobile,
    });

    const cookieStore = await cookies();

    cookieStore.set(
      SESSION_COOKIE_NAME,
      token,
      sessionCookieOptions
    );

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
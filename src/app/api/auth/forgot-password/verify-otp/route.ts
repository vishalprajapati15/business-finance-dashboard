import { NextRequest, NextResponse } from "next/server";
import { cookies, headers } from "next/headers";

import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { ownerVerifyOtpSchema } from "@/lib/validations/auth";
import {
  RESET_TOKEN_COOKIE_NAME,
  sessionCookieOptions,
  signPasswordResetToken,
} from "@/lib/auth";
import { checkLoginRateLimit } from "@/lib/rate-limit";
import { ApiError, handleApiError } from "@/lib/permissions";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ownerVerifyOtpSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    const mobile = parsed.data.mobile.trim();
    const email = parsed.data.email.trim().toLowerCase();
    const otpNumber = Number(parsed.data.otp.trim());

    const headerStore = await headers();
    const ip = headerStore.get("x-forwarded-for") ?? "unknown";
    const rl = checkLoginRateLimit(`otp-verify:${ip}:${mobile}`);

    if (!rl.allowed) {
      throw new ApiError(
        `Too many attempts. Try again in ${rl.retryAfterSeconds} seconds.`,
        429
      );
    }

    await dbConnect();

    const user = await User.findOne({ mobile, role: "owner" }).select(
      "+resetOtp +resetOtpExpiresAt"
    );

    if (!user || user.email.trim().toLowerCase() !== email) {
      throw new ApiError("Owner account details do not match.", 400);
    }

    // Do not match if OTP value is 0 (already verified, expired, or never sent)
    if (!user.resetOtp || user.resetOtp === 0) {
      throw new ApiError("Invalid or inactive OTP. Please request a new OTP.", 400);
    }

    // Check 5-minute expiry; if expired, reset OTP to 0
    if (!user.resetOtpExpiresAt || user.resetOtpExpiresAt.getTime() < Date.now()) {
      user.resetOtp = 0;
      user.resetOtpExpiresAt = null;
      await user.save();
      throw new ApiError("OTP has expired. Please request a new OTP.", 400);
    }

    if (user.resetOtp !== otpNumber) {
      throw new ApiError("Incorrect OTP. Please try again.", 400);
    }

    // OTP verified: set OTP value to 0 immediately
    user.resetOtp = 0;
    user.resetOtpExpiresAt = null;
    await user.save();

    const resetToken = await signPasswordResetToken(user._id.toString());
    const cookieStore = await cookies();
    cookieStore.set(RESET_TOKEN_COOKIE_NAME, resetToken, {
      ...sessionCookieOptions,
      maxAge: 60 * 10,
    });

    return NextResponse.json({
      verified: true,
      message: "OTP verified. You can now reset your password.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
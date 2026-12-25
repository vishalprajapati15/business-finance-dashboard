import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { ownerResetPasswordSchema } from "@/lib/validations/auth";
import {
  RESET_TOKEN_COOKIE_NAME,
  hashPasswordWithSalt,
  verifyPasswordResetToken,
} from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/permissions";

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(RESET_TOKEN_COOKIE_NAME)?.value;

    if (!token) {
      throw new ApiError(
        "Reset session expired. Please verify your OTP again.",
        401
      );
    }

    const tokenPayload = await verifyPasswordResetToken(token);
    if (!tokenPayload) {
      cookieStore.delete(RESET_TOKEN_COOKIE_NAME);
      throw new ApiError(
        "Invalid or expired reset session. Please verify your OTP again.",
        401
      );
    }

    const body = await req.json();
    const parsed = ownerResetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid password.",
        422
      );
    }

    await dbConnect();

    const user = await User.findById(tokenPayload.userId).select(
      "+password +resetOtp +resetOtpExpiresAt"
    );

    if (!user || user.role !== "owner") {
      cookieStore.delete(RESET_TOKEN_COOKIE_NAME);
      throw new ApiError("Owner account not found.", 404);
    }

    // Add salt and hash with 10 rounds, then store in DB
    user.password = await hashPasswordWithSalt(parsed.data.password, 10);
    user.resetOtp = 0;
    user.resetOtpExpiresAt = null;
    await user.save();

    cookieStore.delete(RESET_TOKEN_COOKIE_NAME);

    return NextResponse.json({
      message: "Password reset successfully. Please sign in with your new password.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
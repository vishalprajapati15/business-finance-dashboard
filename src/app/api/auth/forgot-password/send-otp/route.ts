import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";

import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { ownerForgotSendOtpSchema } from "@/lib/validations/auth";
import { sendOtpEmail } from "@/lib/emails/otp-email";
import { checkLoginRateLimit } from "@/lib/rate-limit";
import { ApiError, handleApiError } from "@/lib/permissions";

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ownerForgotSendOtpSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    const mobile = parsed.data.mobile.trim();
    const email = parsed.data.email.trim().toLowerCase();

    const headerStore = await headers();
    const ip = headerStore.get("x-forwarded-for") ?? "unknown";
    const rl = checkLoginRateLimit(`otp-send:${ip}:${mobile}`);

    if (!rl.allowed) {
      throw new ApiError(
        `Too many OTP requests. Try again in ${rl.retryAfterSeconds} seconds.`,
        429
      );
    }

    await dbConnect();

    const user = await User.findOne({ mobile }).select(
      "+resetOtp +resetOtpExpiresAt"
    );

    if (!user) {
      throw new ApiError("Owner account not found with this mobile number.", 404);
    }

    if (user.role !== "owner") {
      throw new ApiError(
        "Only owner accounts can reset password here. Contact your shop owner.",
        403
      );
    }

    if (!user.isActive) {
      throw new ApiError("This account has been deactivated.", 403);
    }

    if (user.email.trim().toLowerCase() !== email) {
      throw new ApiError("Email ID does not match this owner account.", 400);
    }

    const otp = crypto.randomInt(100000, 1000000);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    user.resetOtp = otp;
    user.resetOtpExpiresAt = expiresAt;
    await user.save();

    try {
      await sendOtpEmail({
        to: user.email,
        name: user.name,
        otp,
      });
    } catch (emailErr) {
      user.resetOtp = 0;
      user.resetOtpExpiresAt = null;
      await user.save();
      throw emailErr;
    }

    return NextResponse.json({
      message: "A 6-digit OTP has been sent to your registered email.",
      expiresInSeconds: 300,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
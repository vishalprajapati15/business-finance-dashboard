import { sendEmail } from "@/lib/resend";
import { emailLayout, escapeHtml } from "./email-layout";

export async function sendOtpEmail(params: {
  to: string;
  name: string;
  otp: number;
}): Promise<void> {
  await sendEmail({
    to: params.to,
    subject: "🔐 Your password reset code (valid for 5 minutes) | ByteBahi",
    html: emailLayout({
      shopName: "ByteBahi",
      title: "Password Reset",
      body: `<p>Hi <b>${escapeHtml(params.name)}</b>,</p>
<p>Use this 6-digit OTP to reset your owner account password:</p>
<div style="background:#F4F7FB;border-radius:8px;padding:16px;text-align:center;font-size:30px;font-weight:700;letter-spacing:8px;color:#0F1F3D;">${params.otp}</div>
<p style="color:#64748B;">It expires in <b>5 minutes</b>. If you did not request this, ignore this email and do not share the code.</p>`,
    }),
  });
}
import { sendEmail } from "@/lib/resend";

export async function sendOtpEmail(params: {
  to: string;
  name: string;
  otp: number;
}): Promise<void> {
  await sendEmail({
    to: params.to,
    subject: "Your Admin Password Reset OTP",
    html: `
      <div style="font-family: sans-serif; line-height: 1.5; color: #111827;">
        <h2 style="margin-bottom: 8px;">Password Reset OTP</h2>
        <p>Hi ${params.name},</p>
        <p>Use the 6-digit OTP below to reset your owner account password:</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 6px; margin: 16px 0;">
          ${params.otp}
        </p>
        <p style="color: #4b5563; font-size: 14px;">
          This OTP expires in <strong>5 minutes</strong>. If you did not request this, you can ignore this email.
        </p>
      </div>
    `,
  });
}
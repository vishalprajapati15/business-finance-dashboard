export async function sendOtpEmail(params: {
  to: string;
  name: string;
  otp: number;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";

  if (!apiKey) {
    throw new Error("Missing RESEND_API_KEY environment variable.");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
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
    }),
  });

  if (!res.ok) {
    const details = await res.text().catch(() => "");
    throw new Error(`Resend email failed (${res.status}): ${details}`);
  }
}
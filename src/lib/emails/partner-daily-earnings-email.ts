import { sendEmail } from "@/lib/resend";
import { paiseToRupeesDisplay } from "@/lib/utils";

export async function sendPartnerDailyEarningsEmail(params: {
  to: string;
  partnerName: string;
  shopName: string;
  dateKey: string;
  totalRevenue: number; // integer paise
  totalMyShare: number; // integer paise
  sharedEntriesCount: number;
  pdfBuffer: Buffer;
}): Promise<void> {
  const {
    to,
    partnerName,
    shopName,
    dateKey,
    totalRevenue,
    totalMyShare,
    sharedEntriesCount,
    pdfBuffer,
  } = params;

  await sendEmail({
    to,
    subject: `${shopName} - Today's Earnings (${dateKey})`,
    html: `
      <div style="font-family: sans-serif; line-height: 1.5; color: #111827;">
        <h2 style="margin-bottom: 8px;">Hi ${partnerName},</h2>
        <p>Here is your earnings summary for <strong>${dateKey}</strong> (IST) at <strong>${shopName}</strong>:</p>
        <p>
          Today's Total Revenue: <strong>${paiseToRupeesDisplay(totalRevenue)}</strong><br/>
          Today's My Share: <strong>${paiseToRupeesDisplay(totalMyShare)}</strong><br/>
          Shared Form Entries: <strong>${sharedEntriesCount}</strong>
        </p>
        <p style="color: #4b5563; font-size: 14px;">
          Your detailed shared-form breakdown with totals is attached as a PDF.
        </p>
      </div>
    `,
    attachments: [
      {
        filename: `partner-earnings-${dateKey}.pdf`,
        content: pdfBuffer,
      },
    ],
  });
}
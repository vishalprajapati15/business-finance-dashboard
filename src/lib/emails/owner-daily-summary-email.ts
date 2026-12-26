import { sendEmail } from "@/lib/resend";
import { paiseToRupeesDisplay } from "@/lib/utils";
import type { IDailyShopSummary } from "@/models/daily-shop-summary";

export async function sendOwnerDailySummaryEmail(params: {
  to: string;
  ownerName: string;
  shopName: string;
  dateKey: string;
  summary: IDailyShopSummary;
  pdfBuffer: Buffer;
}): Promise<void> {
  const { to, ownerName, shopName, dateKey, summary, pdfBuffer } = params;

  await sendEmail({
    to,
    subject: `${shopName} - Daily Summary (${ownerName}) - ${dateKey}`,
    html: `
      <div style="font-family: sans-serif; line-height: 1.5; color: #111827;">
        <h2 style="margin-bottom: 8px;">Hi ${ownerName},</h2>
        <p>Daily summary for <strong>${shopName}</strong> on <strong>${dateKey}</strong> (IST):</p>
        <p>
          Gross Collection: <strong>${paiseToRupeesDisplay(summary.totalAmount)}</strong><br/>
          Total Expense: <strong>${paiseToRupeesDisplay(summary.totalExpense)}</strong><br/>
          Net Amount: <strong>${paiseToRupeesDisplay(summary.netAmount)}</strong>
        </p>
        <p style="color: #4b5563; font-size: 14px;">
          The complete daily summary PDF is attached.
        </p>
      </div>
    `,
    attachments: [
      {
        filename: `daily-summary-${dateKey}.pdf`,
        content: pdfBuffer,
      },
    ],
  });
}
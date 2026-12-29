import { sendEmail } from "@/lib/resend";
import { paiseToRupeesDisplay as rs } from "@/lib/utils";
import { formatDateKey, type ReportMeta } from "@/lib/reports/report-meta";
import { emailLayout, escapeHtml, statCards } from "./email-layout";

export async function sendPartnerDailyEarningsEmail(params: {
  to: string;
  partnerName: string;
  shopName: string;
  dateKey: string;
  totalRevenue: number; // integer paise
  totalMyShare: number; // integer paise
  sharedEntriesCount: number;
  pdfBuffer: Buffer;
  meta: ReportMeta;
}): Promise<void> {
  const { to, partnerName, shopName, dateKey, totalRevenue, totalMyShare, sharedEntriesCount, pdfBuffer, meta } = params;
  const date = formatDateKey(dateKey);

  await sendEmail({
    to,
    subject: `💰 ${partnerName}, your share is ${rs(totalMyShare)} | ${shopName}, ${date}`,
    html: emailLayout({
      shopName,
      title: `Partner Earnings Statement · ${date}`,
      meta,
      body: `<p>Hi <b>${escapeHtml(partnerName)}</b>, here are your earnings for the day.</p>
${statCards([
        { label: "Revenue by you", value: rs(totalRevenue), color: "#2563EB" },
        { label: "Your share", value: rs(totalMyShare), color: "#0D9488" },
        { label: "Shared entries", value: String(sharedEntriesCount), color: "#7C3AED" },
      ])}
<p>Thank you for your contribution! 🙌</p>
<p style="color:#64748B;">📎 Your entry-wise breakdown is attached as a PDF.</p>`,
    }),
    attachments: [{ filename: `${meta.reportId}.pdf`, content: pdfBuffer }],
  });
}
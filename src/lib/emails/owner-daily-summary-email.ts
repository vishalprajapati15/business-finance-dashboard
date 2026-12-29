import { sendEmail } from "@/lib/resend";
import { paiseToRupeesDisplay as rs } from "@/lib/utils";
import type { IDailyShopSummary } from "@/models/daily-shop-summary";
import { formatDateKey, type ReportMeta } from "@/lib/reports/report-meta";
import { detailRows, emailLayout, escapeHtml, statCards } from "./email-layout";

export async function sendOwnerDailySummaryEmail(params: {
  to: string;
  ownerName: string;
  shopName: string;
  dateKey: string;
  summary: IDailyShopSummary;
  pdfBuffer: Buffer;
  meta: ReportMeta;
}): Promise<void> {
  const { to, ownerName, shopName, dateKey, summary: s, pdfBuffer, meta } = params;
  const date = formatDateKey(dateKey);

  await sendEmail({
    to,
    subject: `📊 ${shopName} | Daily Summary, ${date} | Net ${rs(s.netAmount)}`,
    html: emailLayout({
      shopName,
      title: `Daily Summary Report · ${date}`,
      meta,
      body: `<p>Hi <b>${escapeHtml(ownerName)}</b>, here is how your business did.</p>
${statCards([
        { label: "Gross", value: rs(s.totalAmount), color: "#2563EB" },
        { label: "Expense", value: rs(s.totalExpense), color: "#DC2626" },
        { label: "Net", value: rs(s.netAmount), color: "#0D9488" },
      ])}
${detailRows([
        ["Cash collection", rs(s.totalCash)],
        ["UPI collection", rs(s.totalUpi)],
        ["Net cash", rs(s.netCash)],
        ["Net UPI", rs(s.netUpi)],
        ["Cash to UPI amount", rs(s.totalCashToUpiAmount)],
        ["Paybingo amount", rs(s.totalPaybingoAmount)],
        ["Transaction charges", rs(s.totalTransactionCharge)],
      ])}
<p style="color:#64748B;">📎 The full report is attached as a PDF.</p>`,
    }),
    attachments: [{ filename: `${meta.reportId}.pdf`, content: pdfBuffer }],
  });
}
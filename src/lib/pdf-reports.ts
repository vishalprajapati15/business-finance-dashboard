import PDFDocument from "pdfkit";
import type { IDailyShopSummary } from "@/models/daily-shop-summary";

function formatRs(paise: number): string {
  const rupees = paise / 100;
  return `Rs. ${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function docToBuffer(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    build(doc);
    doc.end();
  });
}

function drawKeyValueRow(
  doc: PDFKit.PDFDocument,
  label: string,
  value: string,
  y: number,
  bold = false
): number {
  doc
    .font(bold ? "Helvetica-Bold" : "Helvetica")
    .fontSize(10)
    .fillColor("#111827")
    .text(label, 50, y, { width: 320 });

  doc
    .font(bold ? "Helvetica-Bold" : "Helvetica")
    .fontSize(10)
    .fillColor("#111827")
    .text(value, 370, y, { width: 170, align: "right" });

  doc
    .moveTo(40, y + 17)
    .lineTo(555, y + 17)
    .strokeColor("#E5E7EB")
    .lineWidth(0.5)
    .stroke();

  return y + 24;
}

export async function generateOwnerDailySummaryPdfBuffer(params: {
  shopName: string;
  ownerName?: string;
  dateKey: string;
  summary: IDailyShopSummary;
}): Promise<Buffer> {
  const { shopName, ownerName, dateKey, summary } = params;

  return docToBuffer((doc) => {
    doc
      .font("Helvetica-Bold")
      .fontSize(18)
      .fillColor("#111827")
      .text(shopName, 40, 40);

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#4B5563")
      .text(
        `Daily Summary Report${ownerName ? `  |  Owner: ${ownerName}` : ""}  |  Date: ${dateKey} (IST)`,
        40,
        64
      );

    doc
      .moveTo(40, 86)
      .lineTo(555, 86)
      .strokeColor("#111827")
      .lineWidth(1)
      .stroke();

    let y = 104;

    doc.font("Helvetica-Bold").fontSize(12).fillColor("#111827").text("Collection Summary", 40, y);
    y += 22;
    y = drawKeyValueRow(doc, "Total Cash Collection (Entries + Cash Charge)", formatRs(summary.totalCash), y);
    y = drawKeyValueRow(doc, "Total UPI Collection (Entries + UPI Charge)", formatRs(summary.totalUpi), y);
    y = drawKeyValueRow(doc, "Total Amount (Gross Collection)", formatRs(summary.totalAmount), y, true);

    y += 14;
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#111827").text("Expenses", 40, y);
    y += 22;
    y = drawKeyValueRow(doc, "Cash Expense", formatRs(summary.cashExpense), y);
    y = drawKeyValueRow(doc, "UPI Expense", formatRs(summary.upiExpense), y);
    y = drawKeyValueRow(doc, "Total Expense", formatRs(summary.totalExpense), y, true);

    y += 14;
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#111827").text("Net Balance", 40, y);
    y += 22;
    y = drawKeyValueRow(doc, "Net Cash", formatRs(summary.netCash), y);
    y = drawKeyValueRow(doc, "Net UPI", formatRs(summary.netUpi), y);
    y = drawKeyValueRow(doc, "Net Amount", formatRs(summary.netAmount), y, true);

    y += 14;
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#111827").text("Transactions & Charges", 40, y);
    y += 22;
    y = drawKeyValueRow(doc, "Cash to UPI Amount", formatRs(summary.totalCashToUpiAmount), y);
    y = drawKeyValueRow(doc, "Paybingo Amount", formatRs(summary.totalPaybingoAmount), y);
    y = drawKeyValueRow(doc, "Transaction Charge (Cash)", formatRs(summary.totalTransactionChargeCash), y);
    y = drawKeyValueRow(doc, "Transaction Charge (UPI)", formatRs(summary.totalTransactionChargeUpi), y);
    y = drawKeyValueRow(doc, "Total Transaction Charge", formatRs(summary.totalTransactionCharge), y, true);

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#6B7280")
      .text(
        `Source: ${summary.source}  |  Generated automatically by daily snapshot cron`,
        40,
        780,
        { align: "center", width: 515 }
      );
  });
}

export interface SharedEntryRow {
  formName: string;
  serviceName: string;
  ownerShare: number; // paise
  partnerShare: number; // paise
  amount: number; // paise
}

export async function generatePartnerDailyEarningsPdfBuffer(params: {
  shopName: string;
  partnerName: string;
  dateKey: string;
  totalRevenue: number; // paise (all entries created by this partner today)
  totalMyShare: number; // paise (partnerShare sum across all entries today)
  sharedEntries: SharedEntryRow[];
}): Promise<Buffer> {
  const { shopName, partnerName, dateKey, totalRevenue, totalMyShare, sharedEntries } = params;

  const colFormX = 40;
  const colServiceX = 185;
  const colOwnerX = 305;
  const colPartnerX = 390;
  const colTotalX = 475;

  const totalSharedOwner = sharedEntries.reduce((acc, r) => acc + r.ownerShare, 0);
  const totalSharedPartner = sharedEntries.reduce((acc, r) => acc + r.partnerShare, 0);
  const totalSharedAmount = sharedEntries.reduce((acc, r) => acc + r.amount, 0);

  return docToBuffer((doc) => {
    doc
      .font("Helvetica-Bold")
      .fontSize(18)
      .fillColor("#111827")
      .text(shopName, 40, 40);

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#4B5563")
      .text(`Daily Partner Earnings  |  Partner: ${partnerName}  |  Date: ${dateKey} (IST)`, 40, 64);

    doc
      .moveTo(40, 86)
      .lineTo(555, 86)
      .strokeColor("#111827")
      .lineWidth(1)
      .stroke();

    // Summary boxes
    const boxY = 100;
    doc.rect(40, boxY, 248, 56).fillAndStroke("#F3F4F6", "#D1D5DB");
    doc.font("Helvetica").fontSize(9).fillColor("#4B5563").text("Today's Total Revenue (Generated by You)", 52, boxY + 12);
    doc.font("Helvetica-Bold").fontSize(16).fillColor("#111827").text(formatRs(totalRevenue), 52, boxY + 28);

    doc.rect(307, boxY, 248, 56).fillAndStroke("#ECFDF5", "#A7F3D0");
    doc.font("Helvetica").fontSize(9).fillColor("#065F46").text("Today's My Share", 319, boxY + 12);
    doc.font("Helvetica-Bold").fontSize(16).fillColor("#065F46").text(formatRs(totalMyShare), 319, boxY + 28);

    let y = 178;
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#111827").text("Shared Form Entries", 40, y);
    y += 22;

    const drawTableHeader = (topY: number) => {
      doc.rect(40, topY, 515, 22).fill("#111827");
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#FFFFFF");
      doc.text("Form Name", colFormX + 6, topY + 6, { width: 138 });
      doc.text("Service", colServiceX, topY + 6, { width: 115 });
      doc.text("Owner Share", colOwnerX, topY + 6, { width: 80, align: "right" });
      doc.text("My Share", colPartnerX, topY + 6, { width: 80, align: "right" });
      doc.text("Total", colTotalX, topY + 6, { width: 74, align: "right" });
      return topY + 26;
    };

    y = drawTableHeader(y);

    if (sharedEntries.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#6B7280")
        .text("No shared form entries recorded today.", 46, y + 6);
      y += 28;
    } else {
      for (let i = 0; i < sharedEntries.length; i++) {
        if (y > 720) {
          doc.addPage();
          y = drawTableHeader(40);
        }

        const row = sharedEntries[i];
        if (i % 2 === 1) {
          doc.rect(40, y - 3, 515, 20).fill("#F9FAFB");
        }

        doc.font("Helvetica").fontSize(9).fillColor("#111827");
        doc.text(row.formName || "-", colFormX + 6, y, { width: 138, ellipsis: true });
        doc.text(row.serviceName || "-", colServiceX, y, { width: 115, ellipsis: true });
        doc.text(formatRs(row.ownerShare), colOwnerX, y, { width: 80, align: "right" });
        doc.text(formatRs(row.partnerShare), colPartnerX, y, { width: 80, align: "right" });
        doc.text(formatRs(row.amount), colTotalX, y, { width: 74, align: "right" });

        doc
          .moveTo(40, y + 16)
          .lineTo(555, y + 16)
          .strokeColor("#E5E7EB")
          .lineWidth(0.5)
          .stroke();

        y += 22;
      }
    }

    // Totals row at end of table
    if (y > 740) {
      doc.addPage();
      y = 40;
    }

    doc.rect(40, y, 515, 24).fillAndStroke("#E5E7EB", "#111827");
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#111827");
    doc.text("TOTAL", colFormX + 6, y + 7, { width: 250 });
    doc.text(formatRs(totalSharedOwner), colOwnerX, y + 7, { width: 80, align: "right" });
    doc.text(formatRs(totalSharedPartner), colPartnerX, y + 7, { width: 80, align: "right" });
    doc.text(formatRs(totalSharedAmount), colTotalX, y + 7, { width: 74, align: "right" });

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#6B7280")
      .text(
        "Generated automatically by daily snapshot cron",
        40,
        780,
        { align: "center", width: 515 }
      );
  });
}
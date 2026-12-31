import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import DailyShopSummary from "@/models/daily-shop-summary";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";
import { formatTimeIST, getMonthsAgoDateStrIST, getTodayDateStrIST, isValidCalendarDate } from "@/lib/date-utils";

function csvCell(value: string | number): string {
  let str = String(value);

  if (/^\s*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function paiseToRupeesFixed(paise: number): string {
  return (paise / 100).toFixed(2);
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);
    await dbConnect();

    const sp = req.nextUrl.searchParams;
    const format = sp.get("format")?.trim().toLowerCase();
    const dateFrom = sp.get("dateFrom")?.trim() || getMonthsAgoDateStrIST(1);
    const dateTo = sp.get("dateTo")?.trim() || getTodayDateStrIST();
    const page = Math.max(1, Number.parseInt(sp.get("page") ?? "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(sp.get("limit") ?? "31", 10) || 31));

    if (!isValidCalendarDate(dateFrom) || !isValidCalendarDate(dateTo)) {
      throw new ApiError("Invalid date format or calendar date. Expected YYYY-MM-DD.", 400);
    }
    if (dateFrom > dateTo) {
      throw new ApiError("Start date cannot be after end date.", 400);
    }

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const filter = {
      shopId,
      dateKey: { $gte: dateFrom, $lte: dateTo },
    };

    if (format === "csv") {
      const rows = await DailyShopSummary.find(filter)
        .sort({ dateKey: -1 })
        .limit(1000)
        .lean();

      const header = [
        "Date (IST)",
        "Total Amount (INR)",
        "Total Cash (INR)",
        "Total UPI (INR)",
        "Net Amount (INR)",
        "Net Cash (INR)",
        "Net UPI (INR)",
        "Total Expense (INR)",
        "Cash Expense (INR)",
        "UPI Expense (INR)",
        "Cash to UPI Amount (INR)",
        "PayBingo Amount (INR)",
        "Total Transaction Charge (INR)",
        "Cash Transaction Charge (INR)",
        "UPI Transaction Charge (INR)",
        "Entry Count",
        "Total Transactions",
        "Cash to UPI Count",
        "PayBingo Count",
        "Captured At (IST)",
        "Source",
      ]
        .map(csvCell)
        .join(",");

      const lines = rows.map((doc) =>
        [
          doc.dateKey,
          paiseToRupeesFixed(doc.totalAmount),
          paiseToRupeesFixed(doc.totalCash),
          paiseToRupeesFixed(doc.totalUpi),
          paiseToRupeesFixed(doc.netAmount),
          paiseToRupeesFixed(doc.netCash),
          paiseToRupeesFixed(doc.netUpi),
          paiseToRupeesFixed(doc.totalExpense),
          paiseToRupeesFixed(doc.cashExpense),
          paiseToRupeesFixed(doc.upiExpense),
          paiseToRupeesFixed(doc.totalCashToUpiAmount),
          paiseToRupeesFixed(doc.totalPaybingoAmount),
          paiseToRupeesFixed(doc.totalTransactionCharge),
          paiseToRupeesFixed(doc.totalTransactionChargeCash),
          paiseToRupeesFixed(doc.totalTransactionChargeUpi),
          paiseToRupeesFixed(doc.entryCount ?? 0),
          paiseToRupeesFixed(doc.totalTransactions ?? 0),
          paiseToRupeesFixed(doc.cashToUpiCount ?? 0),
          paiseToRupeesFixed(doc.paybingoCount ?? 0),
          formatTimeIST(doc.snapshotAt),
          doc.source,
        ]
          .map(csvCell)
          .join(",")
      );

      const csvBody = [header, ...lines].join("\r\n");
      const filename = `daily-shop-history-${dateFrom}-to-${dateTo}.csv`;

      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const [facet] = await DailyShopSummary.aggregate([
      { $match: filter },
      {
        $facet: {
          items: [
            { $sort: { dateKey: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
          ],
          totals: [
            {
              $group: {
                _id: null,
                totalCount: { $sum: 1 },
                totalAmount: { $sum: "$totalAmount" },
                totalCash: { $sum: "$totalCash" },
                totalUpi: { $sum: "$totalUpi" },
                netAmount: { $sum: "$netAmount" },
                netCash: { $sum: "$netCash" },
                netUpi: { $sum: "$netUpi" },
                totalExpense: { $sum: "$totalExpense" },
                cashExpense: { $sum: "$cashExpense" },
                upiExpense: { $sum: "$upiExpense" },
                totalCashToUpiAmount: { $sum: "$totalCashToUpiAmount" },
                totalPaybingoAmount: { $sum: "$totalPaybingoAmount" },
                totalTransactionCharge: { $sum: "$totalTransactionCharge" },
                totalTransactionChargeCash: { $sum: "$totalTransactionChargeCash" },
                totalTransactionChargeUpi: { $sum: "$totalTransactionChargeUpi" },
                entryCount: { $sum: { $ifNull: ["$entryCount", 0] } },
                totalTransactions: { $sum: { $ifNull: ["$totalTransactions", 0] } },
                cashToUpiCount: { $sum: { $ifNull: ["$cashToUpiCount", 0] } },
                paybingoCount: { $sum: { $ifNull: ["$paybingoCount", 0] } },
              },
            },
          ],
        },
      },
    ]);

    const items = facet?.items ?? [];
    const totalsDoc = facet?.totals?.[0];
    const totalCount: number = totalsDoc?.totalCount ?? 0;

    const totals = totalsDoc
      ? {
        totalAmount: totalsDoc.totalAmount,
        totalCash: totalsDoc.totalCash,
        totalUpi: totalsDoc.totalUpi,
        netAmount: totalsDoc.netAmount,
        netCash: totalsDoc.netCash,
        netUpi: totalsDoc.netUpi,
        totalExpense: totalsDoc.totalExpense,
        cashExpense: totalsDoc.cashExpense,
        upiExpense: totalsDoc.upiExpense,
        totalCashToUpiAmount: totalsDoc.totalCashToUpiAmount,
        totalPaybingoAmount: totalsDoc.totalPaybingoAmount,
        totalTransactionCharge: totalsDoc.totalTransactionCharge,
        totalTransactionChargeCash: totalsDoc.totalTransactionChargeCash,
        totalTransactionChargeUpi: totalsDoc.totalTransactionChargeUpi,
      }
      : {
        totalAmount: 0,
        totalCash: 0,
        totalUpi: 0,
        netAmount: 0,
        netCash: 0,
        netUpi: 0,
        totalExpense: 0,
        cashExpense: 0,
        upiExpense: 0,
        totalCashToUpiAmount: 0,
        totalPaybingoAmount: 0,
        totalTransactionCharge: 0,
        totalTransactionChargeCash: 0,
        totalTransactionChargeUpi: 0,
      };

    return NextResponse.json({
      dateFrom,
      dateTo,
      page,
      limit,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      totals,
      items: items.map((doc: Record<string, unknown> & { _id: mongoose.Types.ObjectId }) => ({
        _id: doc._id.toString(),
        dateKey: doc.dateKey,
        totalAmount: doc.totalAmount,
        totalCash: doc.totalCash,
        totalUpi: doc.totalUpi,
        netAmount: doc.netAmount,
        netCash: doc.netCash,
        netUpi: doc.netUpi,
        totalExpense: doc.totalExpense,
        cashExpense: doc.cashExpense,
        upiExpense: doc.upiExpense,
        totalCashToUpiAmount: doc.totalCashToUpiAmount,
        totalPaybingoAmount: doc.totalPaybingoAmount,
        totalTransactionCharge: doc.totalTransactionCharge,
        totalTransactionChargeCash: doc.totalTransactionChargeCash,
        totalTransactionChargeUpi: doc.totalTransactionChargeUpi,
        entryCount: 0,
        totalTransactions: 0,
        cashToUpiCount: 0,
        paybingoCount: 0,
        snapshotAt: doc.snapshotAt,
        source: doc.source,
        reports: doc.reports ?? [],
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Transaction from "@/models/Transaction";
import Expense from "@/models/Expense";
import {
  getValidatedPerformanceRangeIST,
  getLast7DaysRangeIST,
  getLastNDayLabelsIST,
  getLastNMonthsRangeIST,
  getLastNMonthLabelsIST,
  IST_TIMEZONE,
} from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["partner", "worker"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const userObjectId = new mongoose.Types.ObjectId(session.userId);
    const isWorker = session.role === "worker";

    const sp = req.nextUrl.searchParams;
    const dateFrom = sp.get("dateFrom");
    const dateTo = sp.get("dateTo");

    let range: {
      start: Date;
      end: Date;
      fromStr: string;
      toStr: string;
      minDate: string;
      maxDate: string;
    };
    try {
      range = getValidatedPerformanceRangeIST(dateFrom, dateTo);
    } catch (e) {
      throw new ApiError(
        e instanceof Error ? e.message : "Invalid date range.",
        422
      );
    }

    const { start, end, fromStr, toStr, minDate, maxDate } = range;
    const { start: last7Start, end: last7End } = getLast7DaysRangeIST();
    const { start: monthsStart, end: monthsEnd } = getLastNMonthsRangeIST(6);

    const entryScope = { shopId, createdBy: userObjectId, createdByRole: session.role };
    const userScope = { shopId, userId: userObjectId };

    const rangeStart = new Date(Math.min(start.getTime(), last7Start.getTime()));
    const rangeEnd = new Date(Math.max(end.getTime(), last7End.getTime()));
    const expRangeStart = new Date(Math.min(rangeStart.getTime(), monthsStart.getTime()));
    const expRangeEnd = new Date(Math.max(rangeEnd.getTime(), monthsEnd.getTime()));

    const selectedDateMatch = { createdAt: { $gte: start, $lt: end } };
    const last7DateMatch = { createdAt: { $gte: last7Start, $lt: last7End } };
    const monthsDateMatch = { createdAt: { $gte: monthsStart, $lt: monthsEnd } };

    // Reduced from 11 DB calls to 3 (one $facet per collection).
    const [entryFacetRes, txnFacetRes, expFacetRes] = await Promise.all([
      Entry.aggregate([
        { $match: { ...entryScope, createdAt: { $gte: rangeStart, $lt: rangeEnd } } },
        {
          $facet: {
            summary: [
              { $match: selectedDateMatch },
              {
                $group: {
                  _id: null,
                  totalEntries: { $sum: 1 },
                  totalCollection: { $sum: "$amount" },
                  cashCollection: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                  },
                  upiCollection: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
                  },
                  ownerShare: { $sum: "$ownerShare" },
                  ownerShareCash: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$ownerShare", 0] },
                  },
                  ownerShareUpi: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$ownerShare", 0] },
                  },
                  myShare: { $sum: "$partnerShare" },
                  myShareCash: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$partnerShare", 0] },
                  },
                  myShareUpi: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$partnerShare", 0] },
                  },
                },
              },
            ],
            daily: [
              { $match: last7DateMatch },
              {
                $project: {
                  amount: 1,
                  paymentMethod: 1,
                  dayKey: {
                    $dateToString: {
                      format: "%Y-%m-%d",
                      date: "$createdAt",
                      timezone: IST_TIMEZONE,
                    },
                  },
                },
              },
              {
                $group: {
                  _id: "$dayKey",
                  totalAmount: { $sum: "$amount" },
                  cashAmount: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                  },
                  upiAmount: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
                  },
                  count: { $sum: 1 },
                },
              },
            ],
            paymentSplit: [
              { $match: selectedDateMatch },
              {
                $group: {
                  _id: "$paymentMethod",
                  value: { $sum: "$amount" },
                  count: { $sum: 1 },
                },
              },
            ],
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { ...userScope, createdAt: { $gte: rangeStart, $lt: rangeEnd } } },
        {
          $facet: {
            summary: [
              { $match: selectedDateMatch },
              {
                $group: {
                  _id: null,
                  totalTransactions: { $sum: 1 },
                  totalAmount: { $sum: "$amount" },
                  cashToUpiAmount: {
                    $sum: {
                      $cond: [{ $eq: ["$transactionType", "cash_to_upi"] }, "$amount", 0],
                    },
                  },
                  paybingoAmount: {
                    $sum: {
                      $cond: [{ $eq: ["$transactionType", "paybingo"] }, "$amount", 0],
                    },
                  },
                  totalCharge: { $sum: "$charge" },
                  cashCharge: {
                    $sum: { $cond: [{ $eq: ["$chargeMethod", "cash"] }, "$charge", 0] },
                  },
                  upiCharge: {
                    $sum: { $cond: [{ $eq: ["$chargeMethod", "upi"] }, "$charge", 0] },
                  },
                },
              },
            ],
            daily: [
              { $match: last7DateMatch },
              {
                $project: {
                  amount: 1,
                  charge: 1,
                  transactionType: 1,
                  dayKey: {
                    $dateToString: {
                      format: "%Y-%m-%d",
                      date: "$createdAt",
                      timezone: IST_TIMEZONE,
                    },
                  },
                },
              },
              {
                $group: {
                  _id: "$dayKey",
                  totalAmount: { $sum: "$amount" },
                  cashToUpiAmount: {
                    $sum: {
                      $cond: [{ $eq: ["$transactionType", "cash_to_upi"] }, "$amount", 0],
                    },
                  },
                  paybingoAmount: {
                    $sum: {
                      $cond: [{ $eq: ["$transactionType", "paybingo"] }, "$amount", 0],
                    },
                  },
                  totalCharge: { $sum: "$charge" },
                  count: { $sum: 1 },
                },
              },
            ],
            chargeSplit: [
              { $match: selectedDateMatch },
              {
                $group: {
                  _id: "$chargeMethod",
                  value: { $sum: "$charge" },
                  count: { $sum: 1 },
                },
              },
            ],
          },
        },
      ]),
      Expense.aggregate([
        { $match: { ...userScope, createdAt: { $gte: expRangeStart, $lt: expRangeEnd } } },
        {
          $facet: {
            summary: [
              { $match: selectedDateMatch },
              {
                $group: {
                  _id: null,
                  totalExpenses: { $sum: 1 },
                  totalAmount: { $sum: "$amount" },
                  cashAmount: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                  },
                  upiAmount: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
                  },
                },
              },
            ],
            last7: [
              { $match: last7DateMatch },
              {
                $project: {
                  amount: 1,
                  dayKey: {
                    $dateToString: {
                      format: "%Y-%m-%d",
                      date: "$createdAt",
                      timezone: IST_TIMEZONE,
                    },
                  },
                },
              },
              { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
            ],
            monthlyTrend: [
              { $match: monthsDateMatch },
              {
                $project: {
                  amount: 1,
                  paymentMethod: 1,
                  monthKey: {
                    $dateToString: {
                      format: "%Y-%m",
                      date: "$createdAt",
                      timezone: IST_TIMEZONE,
                    },
                  },
                },
              },
              {
                $group: {
                  _id: "$monthKey",
                  total: { $sum: "$amount" },
                  cash: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                  },
                  upi: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
                  },
                },
              },
            ],
            paymentSplit: [
              { $match: selectedDateMatch },
              {
                $group: {
                  _id: "$paymentMethod",
                  total: { $sum: "$amount" },
                  count: { $sum: 1 },
                },
              },
            ],
            category: [
              { $match: selectedDateMatch },
              {
                $group: {
                  _id: "$category",
                  total: { $sum: "$amount" },
                  count: { $sum: 1 },
                },
              },
              { $sort: { total: -1 } },
            ],
          },
        },
      ]),
    ]);

    const entryFacet = entryFacetRes[0] ?? {};
    const entrySummaryAgg = entryFacet.summary ?? [];
    const entryDailyAgg = entryFacet.daily ?? [];
    const entryPaymentSplitAgg = entryFacet.paymentSplit ?? [];

    const txnFacet = txnFacetRes[0] ?? {};
    const txnSummaryAgg = txnFacet.summary ?? [];
    const txnDailyAgg = txnFacet.daily ?? [];
    const txnChargeSplitAgg = txnFacet.chargeSplit ?? [];

    const expFacet = expFacetRes[0] ?? {};
    const expSummaryAgg = expFacet.summary ?? [];
    const expLast7Agg = expFacet.last7 ?? [];
    const expMonthlyTrendAgg = expFacet.monthlyTrend ?? [];
    const expPaymentSplitAgg = expFacet.paymentSplit ?? [];
    const expCategoryAgg = expFacet.category ?? [];

    const dayLabels = getLastNDayLabelsIST(7);
    const monthLabels = getLastNMonthLabelsIST(6);

    const rawEntrySummary = entrySummaryAgg[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
      cashCollection: 0,
      upiCollection: 0,
      ownerShare: 0,
      ownerShareCash: 0,
      ownerShareUpi: 0,
      myShare: 0,
      myShareCash: 0,
      myShareUpi: 0,
    };

    const entryDailyMap = new Map<
      string,
      {
        _id: string;
        totalAmount: number;
        cashAmount: number;
        upiAmount: number;
        count: number;
      }
    >(
      entryDailyAgg.map(
        (d: {
          _id: string;
          totalAmount: number;
          cashAmount: number;
          upiAmount: number;
          count: number;
        }) => [d._id, d]
      )
    );
    const entryDailyCollection = dayLabels.map((date) => {
      const row = entryDailyMap.get(date);
      return {
        date,
        totalAmount: row?.totalAmount ?? 0,
        cashAmount: row?.cashAmount ?? 0,
        upiAmount: row?.upiAmount ?? 0,
        count: row?.count ?? 0,
      };
    });

    const entryCashRow = entryPaymentSplitAgg.find(
      (p: { _id: string }) => p._id === "cash"
    );
    const entryUpiRow = entryPaymentSplitAgg.find(
      (p: { _id: string }) => p._id === "upi"
    );

    const rawTxnSummary = txnSummaryAgg[0] ?? {
      totalTransactions: 0,
      totalAmount: 0,
      cashToUpiAmount: 0,
      paybingoAmount: 0,
      totalCharge: 0,
      cashCharge: 0,
      upiCharge: 0,
    };

    const txnDailyMap = new Map<
      string,
      {
        _id: string;
        totalAmount: number;
        cashToUpiAmount: number;
        paybingoAmount: number;
        totalCharge: number;
        count: number;
      }
    >(
      txnDailyAgg.map(
        (d: {
          _id: string;
          totalAmount: number;
          cashToUpiAmount: number;
          paybingoAmount: number;
          totalCharge: number;
          count: number;
        }) => [d._id, d]
      )
    );
    const txnDailyVolume = dayLabels.map((date) => {
      const row = txnDailyMap.get(date);
      return {
        date,
        totalAmount: row?.totalAmount ?? 0,
        cashToUpiAmount: row?.cashToUpiAmount ?? 0,
        paybingoAmount: row?.paybingoAmount ?? 0,
        totalCharge: row?.totalCharge ?? 0,
        count: row?.count ?? 0,
      };
    });

    const txnCashChargeRow = txnChargeSplitAgg.find(
      (c: { _id: string }) => c._id === "cash"
    );
    const txnUpiChargeRow = txnChargeSplitAgg.find(
      (c: { _id: string }) => c._id === "upi"
    );

    const rawExpSummary = expSummaryAgg[0] ?? {
      totalExpenses: 0,
      totalAmount: 0,
      cashAmount: 0,
      upiAmount: 0,
    };

    const expDayMap = new Map<string, number>(
      expLast7Agg.map((d: { _id: string; total: number }) => [d._id, d.total])
    );
    const dailyRevenueVsExpense = dayLabels.map((date) => {
      const revenue = entryDailyMap.get(date)?.totalAmount ?? 0;
      const expenses = expDayMap.get(date) ?? 0;
      return {
        date,
        revenue,
        expenses,
        netCollection: revenue - expenses,
      };
    });

    const expMonthMap = new Map<
      string,
      { _id: string; total: number; cash: number; upi: number }
    >(
      expMonthlyTrendAgg.map(
        (m: { _id: string; total: number; cash: number; upi: number }) => [m._id, m]
      )
    );
    const monthlyExpenseTrends = monthLabels.map(({ key, label }) => {
      const row = expMonthMap.get(key);
      return {
        month: key,
        label,
        expenses: row?.total ?? 0,
        cashExpenses: row?.cash ?? 0,
        upiExpenses: row?.upi ?? 0,
      };
    });

    const expCashSplit = expPaymentSplitAgg.find(
      (p: { _id: string }) => p._id === "cash"
    );
    const expUpiSplit = expPaymentSplitAgg.find(
      (p: { _id: string }) => p._id === "upi"
    );

    return NextResponse.json({
      role: session.role,
      dateRange: {
        from: fromStr,
        to: toStr,
        minDate,
        maxDate,
      },
      entries: {
        summary: {
          totalEntries: rawEntrySummary.totalEntries,
          totalCollection: rawEntrySummary.totalCollection,
          cashCollection: rawEntrySummary.cashCollection,
          upiCollection: rawEntrySummary.upiCollection,
          ownerShare: isWorker ? 0 : rawEntrySummary.ownerShare,
          ownerShareCash: isWorker ? 0 : rawEntrySummary.ownerShareCash,
          ownerShareUpi: isWorker ? 0 : rawEntrySummary.ownerShareUpi,
          myShare: isWorker ? 0 : rawEntrySummary.myShare,
          myShareCash: isWorker ? 0 : rawEntrySummary.myShareCash,
          myShareUpi: isWorker ? 0 : rawEntrySummary.myShareUpi,
        },
        charts: {
          dailyCollection: entryDailyCollection,
          paymentMethodSplit: [
            {
              name: "Cash",
              value: entryCashRow?.value ?? 0,
              count: entryCashRow?.count ?? 0,
            },
            {
              name: "UPI",
              value: entryUpiRow?.value ?? 0,
              count: entryUpiRow?.count ?? 0,
            },
          ],
        },
      },
      transactions: {
        summary: {
          totalTransactions: rawTxnSummary.totalTransactions,
          totalAmount: rawTxnSummary.totalAmount,
          cashToUpiAmount: rawTxnSummary.cashToUpiAmount,
          paybingoAmount: rawTxnSummary.paybingoAmount,
          totalCharge: rawTxnSummary.totalCharge,
          cashCharge: rawTxnSummary.cashCharge,
          upiCharge: rawTxnSummary.upiCharge,
          ownerShare: rawTxnSummary.totalCharge,
          ownerShareCash: rawTxnSummary.cashCharge,
          ownerShareUpi: rawTxnSummary.upiCharge,
          myShare: 0,
          myShareCash: 0,
          myShareUpi: 0,
        },
        charts: {
          dailyVolume: txnDailyVolume,
          chargeMethodSplit: [
            {
              name: "Cash",
              value: txnCashChargeRow?.value ?? 0,
              count: txnCashChargeRow?.count ?? 0,
            },
            {
              name: "UPI",
              value: txnUpiChargeRow?.value ?? 0,
              count: txnUpiChargeRow?.count ?? 0,
            },
          ],
        },
      },
      expenses: {
        summary: {
          totalExpenses: rawExpSummary.totalExpenses,
          totalAmount: rawExpSummary.totalAmount,
          cashAmount: rawExpSummary.cashAmount,
          upiAmount: rawExpSummary.upiAmount,
          ownerShare: rawExpSummary.totalAmount,
          ownerShareCash: rawExpSummary.cashAmount,
          ownerShareUpi: rawExpSummary.upiAmount,
          myShare: 0,
          myShareCash: 0,
          myShareUpi: 0,
        },
        charts: {
          dailyRevenueVsExpense,
          monthlyExpenseTrends,
          paymentDistribution: [
            {
              name: "Cash",
              value: expCashSplit?.total ?? 0,
              count: expCashSplit?.count ?? 0,
            },
            {
              name: "UPI",
              value: expUpiSplit?.total ?? 0,
              count: expUpiSplit?.count ?? 0,
            },
          ],
          categoryBreakdown: expCategoryAgg.map(
            (c: { _id: string; total: number; count: number }) => ({
              category: c._id,
              total: c.total,
              count: c.count,
            })
          ),
        },
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

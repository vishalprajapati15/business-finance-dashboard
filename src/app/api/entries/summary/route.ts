import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import {
  getTodayRangeIST,
  getThisMonthRangeIST,
  getLast7DaysRangeIST,
  getLastNDayLabelsIST,
  getLastNMonthsRangeIST,
  getLastNMonthLabelsIST,
  getCustomRangeIST,
  IST_TIMEZONE,
} from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

interface AggregateTotals {
  totalEntries: number;
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  cashCount: number;
  upiCount: number;
  partnerShare: number;
  ownerShare: number;
}

const EMPTY_TOTALS: AggregateTotals = {
  totalEntries: 0,
  totalAmount: 0,
  cashAmount: 0,
  upiAmount: 0,
  cashCount: 0,
  upiCount: 0,
  partnerShare: 0,
  ownerShare: 0,
};

function buildTotalsGroupStage() {
  return {
    $group: {
      _id: null,
      totalEntries: { $sum: 1 },
      totalAmount: { $sum: "$amount" },
      cashAmount: {
        $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
      },
      upiAmount: {
        $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
      },
      cashCount: {
        $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, 1, 0] },
      },
      upiCount: {
        $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, 1, 0] },
      },
      partnerShare: { $sum: "$partnerShare" },
      ownerShare: { $sum: "$ownerShare" },
    },
  };
}

function sanitizeTotalsForRole(totals: AggregateTotals, role: string) {
  if (role === "worker") {
    return {
      totalEntries: totals.totalEntries,
      totalAmount: totals.totalAmount,
      cashAmount: totals.cashAmount,
      upiAmount: totals.upiAmount,
      cashCount: totals.cashCount,
      upiCount: totals.upiCount,
      partnerShare: 0,
      ownerShare: 0,
    };
  }
  return totals;
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession();
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const isOwner = session.role === "owner";
    const userObjectId = new mongoose.Types.ObjectId(session.userId);

    const scope: Record<string, unknown> = isOwner
      ? { shopId }
      : { shopId, createdBy: userObjectId, createdByRole: session.role };

    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();
    const { start: last7Start, end: last7End } = getLast7DaysRangeIST();
    const { start: monthsStart, end: monthsEnd } = getLastNMonthsRangeIST(6);

    const sp = req.nextUrl.searchParams;
    const dateFrom = sp.get("dateFrom");
    const dateTo = sp.get("dateTo");
    let customRange: { start: Date; end: Date } | null = null;
    if (dateFrom && dateTo) {
      try {
        customRange = getCustomRangeIST(dateFrom, dateTo);
      } catch (e) {
        throw new ApiError(e instanceof Error ? e.message : "Invalid date range.", 422);
      }
    }

    const chartMatchDate = customRange
      ? { $gte: customRange.start, $lt: customRange.end }
      : { $gte: monthStart, $lt: monthEnd };

    // Reduced from 8 DB calls to 1 using $facet.
    const [facet] = await Entry.aggregate([
      { $match: scope },
      {
        $facet: {
          allTime: [buildTotalsGroupStage()],
          today: [
            { $match: { createdAt: { $gte: todayStart, $lt: todayEnd } } },
            buildTotalsGroupStage(),
          ],
          month: [
            { $match: { createdAt: { $gte: monthStart, $lt: monthEnd } } },
            buildTotalsGroupStage(),
          ],
          ...(customRange
            ? {
                custom: [
                  { $match: { createdAt: { $gte: customRange.start, $lt: customRange.end } } },
                  buildTotalsGroupStage(),
                ],
              }
            : {}),
          daily: [
            { $match: { createdAt: { $gte: last7Start, $lt: last7End } } },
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
          monthly: [
            { $match: { createdAt: { $gte: monthsStart, $lt: monthsEnd } } },
            {
              $project: {
                amount: 1,
                cashAmount: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                upiAmount: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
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
                totalAmount: { $sum: "$amount" },
                cashAmount: { $sum: "$cashAmount" },
                upiAmount: { $sum: "$upiAmount" },
                count: { $sum: 1 },
              },
            },
          ],
          paymentSplit: [
            { $match: { createdAt: chartMatchDate } },
            {
              $group: {
                _id: "$paymentMethod",
                value: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
          ],
          serviceBreakdown: [
            { $match: { createdAt: chartMatchDate } },
            {
              $group: {
                _id: "$serviceName",
                total: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
            { $sort: { total: -1 } },
            { $limit: 8 },
          ],
        },
      },
    ]);

    const allTimeAgg = facet?.allTime ?? [];
    const todayAgg = facet?.today ?? [];
    const monthAgg = facet?.month ?? [];
    const customAgg = facet?.custom ?? [];
    const dailyAgg = facet?.daily ?? [];
    const monthlyAgg = facet?.monthly ?? [];
    const paymentSplitAgg = facet?.paymentSplit ?? [];
    const serviceBreakdownAgg = facet?.serviceBreakdown ?? [];

    const dayLabels = getLastNDayLabelsIST(7);
    const dailyMap = new Map<
      string,
      {
        _id: string;
        totalAmount: number;
        cashAmount: number;
        upiAmount: number;
        count: number;
      }
    >(
      dailyAgg.map(
        (d: {
          _id: string;
          totalAmount: number;
          cashAmount: number;
          upiAmount: number;
          count: number;
        }) => [d._id, d]
      )
    );
    const dailyCollection = dayLabels.map((date) => {
      const row = dailyMap.get(date);
      return {
        date,
        totalAmount: row?.totalAmount ?? 0,
        cashAmount: row?.cashAmount ?? 0,
        upiAmount: row?.upiAmount ?? 0,
        count: row?.count ?? 0,
      };
    });

    const monthLabels = getLastNMonthLabelsIST(6);
    const monthMap = new Map<
      string,
      {
        _id: string;
        totalAmount: number;
        cashAmount: number;
        upiAmount: number;
        count: number;
      }
    >(
      monthlyAgg.map(
        (m: {
          _id: string;
          totalAmount: number;
          cashAmount: number;
          upiAmount: number;
          count: number;
        }) => [m._id, m]
      )
    );
    const monthlyTrends = monthLabels.map(({ key, label }) => {
      const row = monthMap.get(key);
      return {
        month: key,
        label,
        totalAmount: row?.totalAmount ?? 0,
        cashAmount: row?.cashAmount ?? 0,
        upiAmount: row?.upiAmount ?? 0,
        count: row?.count ?? 0,
      };
    });

    const cashRow = paymentSplitAgg.find((p: { _id: string }) => p._id === "cash");
    const upiRow = paymentSplitAgg.find((p: { _id: string }) => p._id === "upi");

    return NextResponse.json({
      allTime: sanitizeTotalsForRole(allTimeAgg[0] ?? EMPTY_TOTALS, session.role),
      today: sanitizeTotalsForRole(todayAgg[0] ?? EMPTY_TOTALS, session.role),
      month: sanitizeTotalsForRole(monthAgg[0] ?? EMPTY_TOTALS, session.role),
      custom: customRange
        ? sanitizeTotalsForRole(customAgg[0] ?? EMPTY_TOTALS, session.role)
        : null,
      charts: {
        dailyCollection,
        monthlyTrends,
        paymentMethodSplit: [
          { name: "Cash", value: cashRow?.value ?? 0, count: cashRow?.count ?? 0 },
          { name: "UPI", value: upiRow?.value ?? 0, count: upiRow?.count ?? 0 },
        ],
        serviceBreakdown: serviceBreakdownAgg.map(
          (s: { _id: string; total: number; count: number }) => ({
            serviceName: s._id,
            total: s.total,
            count: s.count,
          })
        ),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

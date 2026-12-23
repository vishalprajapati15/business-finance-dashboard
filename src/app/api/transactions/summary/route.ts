import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import User from "@/models/User";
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
  totalTransactions: number;
  cashToUpiCount: number;
  paybingoCount: number;
  totalAmount: number;
  cashToUpiAmount: number;
  paybingoAmount: number;
  totalCharge: number;
  cashCharge: number;
  upiCharge: number;
}

const EMPTY_TOTALS: AggregateTotals = {
  totalTransactions: 0,
  cashToUpiCount: 0,
  paybingoCount: 0,
  totalAmount: 0,
  cashToUpiAmount: 0,
  paybingoAmount: 0,
  totalCharge: 0,
  cashCharge: 0,
  upiCharge: 0,
};

function buildTotalsGroupStage() {
  return {
    $group: {
      _id: null,
      totalTransactions: { $sum: 1 },
      cashToUpiCount: {
        $sum: { $cond: [{ $eq: ["$transactionType", "cash_to_upi"] }, 1, 0] },
      },
      paybingoCount: {
        $sum: { $cond: [{ $eq: ["$transactionType", "paybingo"] }, 1, 0] },
      },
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
  };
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
      : { shopId, userId: userObjectId };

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
        throw new ApiError(
          e instanceof Error ? e.message : "Invalid date range.",
          422
        );
      }
    }

    const chartMatchDate = customRange
      ? { $gte: customRange.start, $lt: customRange.end }
      : { $gte: monthStart, $lt: monthEnd };

    // Reduced from 9 DB calls to 1 (or 2 for legacy tokens without username).
    const [txnFacetRes, currentUserDoc] = await Promise.all([
      Transaction.aggregate([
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
                    {
                      $match: {
                        createdAt: { $gte: customRange.start, $lt: customRange.end },
                      },
                    },
                    buildTotalsGroupStage(),
                  ],
                }
              : {}),
            daily: [
              { $match: { createdAt: { $gte: last7Start, $lt: last7End } } },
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
            monthly: [
              { $match: { createdAt: { $gte: monthsStart, $lt: monthsEnd } } },
              {
                $project: {
                  amount: 1,
                  charge: 1,
                  chargeMethod: 1,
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
                  totalCharge: { $sum: "$charge" },
                  cashCharge: {
                    $sum: { $cond: [{ $eq: ["$chargeMethod", "cash"] }, "$charge", 0] },
                  },
                  upiCharge: {
                    $sum: { $cond: [{ $eq: ["$chargeMethod", "upi"] }, "$charge", 0] },
                  },
                  count: { $sum: 1 },
                },
              },
            ],
            typeDist: [
              { $match: { createdAt: chartMatchDate } },
              {
                $group: {
                  _id: "$transactionType",
                  amount: { $sum: "$amount" },
                  charge: { $sum: "$charge" },
                  count: { $sum: 1 },
                },
              },
            ],
            chargeSplit: [
              { $match: { createdAt: chartMatchDate } },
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
      session.username
        ? Promise.resolve(null)
        : User.findById(session.userId)
            .select("name username mobile role")
            .lean(),
    ]);

    const facet = txnFacetRes[0] ?? {};
    const allTimeAgg = facet.allTime ?? [];
    const todayAgg = facet.today ?? [];
    const monthAgg = facet.month ?? [];
    const customAgg = facet.custom ?? [];
    const dailyAgg = facet.daily ?? [];
    const monthlyAgg = facet.monthly ?? [];
    const typeDistAgg = facet.typeDist ?? [];
    const chargeSplitAgg = facet.chargeSplit ?? [];

    const dayLabels = getLastNDayLabelsIST(7);
    const dailyMap = new Map<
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
      dailyAgg.map(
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
    const dailyVolume = dayLabels.map((date) => {
      const row = dailyMap.get(date);
      return {
        date,
        totalAmount: row?.totalAmount ?? 0,
        cashToUpiAmount: row?.cashToUpiAmount ?? 0,
        paybingoAmount: row?.paybingoAmount ?? 0,
        totalCharge: row?.totalCharge ?? 0,
        count: row?.count ?? 0,
      };
    });

    const monthLabels = getLastNMonthLabelsIST(6);
    const monthMap = new Map<
      string,
      {
        _id: string;
        totalAmount: number;
        totalCharge: number;
        cashCharge: number;
        upiCharge: number;
        count: number;
      }
    >(
      monthlyAgg.map(
        (m: {
          _id: string;
          totalAmount: number;
          totalCharge: number;
          cashCharge: number;
          upiCharge: number;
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
        totalCharge: row?.totalCharge ?? 0,
        cashCharge: row?.cashCharge ?? 0,
        upiCharge: row?.upiCharge ?? 0,
        count: row?.count ?? 0,
      };
    });

    const cashToUpiRow = typeDistAgg.find(
      (t: { _id: string }) => t._id === "cash_to_upi"
    );
    const paybingoRow = typeDistAgg.find(
      (t: { _id: string }) => t._id === "paybingo"
    );

    const cashChargeRow = chargeSplitAgg.find(
      (c: { _id: string }) => c._id === "cash"
    );
    const upiChargeRow = chargeSplitAgg.find(
      (c: { _id: string }) => c._id === "upi"
    );

    return NextResponse.json({
      currentUser: currentUserDoc
        ? {
            userId: currentUserDoc._id.toString(),
            name: currentUserDoc.name,
            username: currentUserDoc.username ?? currentUserDoc.mobile,
            role: currentUserDoc.role,
          }
        : {
            userId: session.userId,
            name: session.name,
            username: session.username ?? session.mobile,
            role: session.role,
          },
      allTime: allTimeAgg[0] ?? EMPTY_TOTALS,
      today: todayAgg[0] ?? EMPTY_TOTALS,
      month: monthAgg[0] ?? EMPTY_TOTALS,
      custom: customRange ? (customAgg[0] ?? EMPTY_TOTALS) : null,
      charts: {
        dailyVolume,
        monthlyTrends,
        typeDistribution: [
          {
            name: "Cash to UPI",
            value: cashToUpiRow?.amount ?? 0,
            charge: cashToUpiRow?.charge ?? 0,
            count: cashToUpiRow?.count ?? 0,
          },
          {
            name: "PayBingo",
            value: paybingoRow?.amount ?? 0,
            charge: paybingoRow?.charge ?? 0,
            count: paybingoRow?.count ?? 0,
          },
        ],
        chargeMethodSplit: [
          {
            name: "Cash",
            value: cashChargeRow?.value ?? 0,
            count: cashChargeRow?.count ?? 0,
          },
          {
            name: "UPI",
            value: upiChargeRow?.value ?? 0,
            count: upiChargeRow?.count ?? 0,
          },
        ],
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

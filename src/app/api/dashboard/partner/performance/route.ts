import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import { getThisMonthRangeIST, getCustomRangeIST, IST_TIMEZONE } from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["partner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);

    const dateFrom = req.nextUrl.searchParams.get("dateFrom");
    const dateTo = req.nextUrl.searchParams.get("dateTo");
    let range: { start: Date; end: Date };
    if (dateFrom && dateTo) {
      try {
        range = getCustomRangeIST(dateFrom, dateTo);
      } catch (e) {
        throw new ApiError(e instanceof Error ? e.message : "Invalid date range.", 422);
      }
    } else {
      range = getThisMonthRangeIST();
    }
    const { start, end } = range;
    const rangeMatch = { createdAt: { $gte: start, $lt: end } };

    // Reduced from 4 DB calls to 1 using $facet.
    const [facet] = await Entry.aggregate([
      { $match: { shopId, createdBy } },
      {
        $facet: {
          summary: [
            { $match: rangeMatch },
            {
              $group: {
                _id: null,
                totalEntries: { $sum: 1 },
                totalCollection: { $sum: "$amount" },
                partnerShare: { $sum: "$partnerShare" },
                ownerShare: { $sum: "$ownerShare" },
              },
            },
          ],
          dailyCollection: [
            { $match: rangeMatch },
            {
              $project: {
                amount: 1,
                dayKey: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: IST_TIMEZONE },
                },
              },
            },
            { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
            { $sort: { _id: 1 } },
          ],
          serviceWise: [
            { $match: rangeMatch },
            {
              $group: {
                _id: "$serviceName",
                total: { $sum: "$amount" },
                partnerShare: { $sum: "$partnerShare" },
              },
            },
            { $sort: { total: -1 } },
          ],
          monthlyHistory: [
            {
              $project: {
                partnerShare: 1,
                monthKey: {
                  $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: IST_TIMEZONE },
                },
              },
            },
            { $group: { _id: "$monthKey", partnerEarnings: { $sum: "$partnerShare" } } },
            { $sort: { _id: -1 } },
            { $limit: 6 },
          ],
        },
      },
    ]);

    const summary = facet?.summary?.[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
      partnerShare: 0,
      ownerShare: 0,
    };
    const dailyAgg = facet?.dailyCollection ?? [];
    const serviceAgg = facet?.serviceWise ?? [];
    const monthlyHistory = facet?.monthlyHistory ?? [];

    return NextResponse.json({
      summary,
      dailyCollection: dailyAgg.map((d: { _id: string; total: number }) => ({
        date: d._id,
        total: d.total,
      })),
      serviceWise: serviceAgg.map((s: { _id: string; total: number; partnerShare: number }) => ({
        service: s._id,
        total: s.total,
        partnerShare: s.partnerShare,
      })),
      monthlyEarnings: monthlyHistory
        .map((m: { _id: string; partnerEarnings: number }) => ({
          month: m._id,
          partnerEarnings: m.partnerEarnings,
        }))
        .reverse(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

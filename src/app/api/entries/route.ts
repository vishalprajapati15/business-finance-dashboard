import User from "@/models/User";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Service from "@/models/Service";
import { createEntrySchema } from "@/lib/validations/entry";
import { calculateShares } from "@/lib/calculations";
import { rupeesToPaise } from "@/lib/utils";
import {
  getTodayRangeIST,
  getYesterdayRangeIST,
  getLast7DaysRangeIST,
  getThisMonthRangeIST,
  getCustomRangeIST,
  formatDateIST,
  formatTimeIST,
} from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError, assertValidObjectId } from "@/lib/permissions";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession();
    await dbConnect();

    const sp = req.nextUrl.searchParams;
    const filter: Record<string, unknown> = { shopId: new mongoose.Types.ObjectId(session.shopId) };

    if (session.role === "owner") {
      const userId = sp.get("userId");
      const role = sp.get("role");

      if (userId) {
        assertValidObjectId(userId, "user ID");
        filter.createdBy = new mongoose.Types.ObjectId(userId);
      }
      if (role === "partner" || role === "worker") filter.createdByRole = role;
    } else {
      // Strict isolation: partner / worker can only ever see their own created entries.
      filter.createdBy = new mongoose.Types.ObjectId(session.userId);
      filter.createdByRole = session.role;
    }

    const serviceId = sp.get("serviceId");
    if (serviceId) {
      assertValidObjectId(serviceId, "service ID");
      filter.serviceId = new mongoose.Types.ObjectId(serviceId);
    }

    const paymentMethod = sp.get("paymentMethod");
    if (paymentMethod === "cash" || paymentMethod === "upi") {
      filter.paymentMethod = paymentMethod;
    }

    const serviceType = sp.get("serviceType");
    if (
      session.role !== "worker" &&
      (serviceType === "shared" || serviceType === "non-shared")
    ) {
      filter.serviceTypeSnapshot = serviceType;
    }

    const search = sp.get("search")?.trim();
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { serviceName: { $regex: safeSearch, $options: "i" } },
        { formName: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const period = sp.get("period");
    const dateFrom = sp.get("dateFrom");
    const dateTo = sp.get("dateTo");

    if (dateFrom && dateTo) {
      try {
        const { start, end } = getCustomRangeIST(dateFrom, dateTo);
        filter.createdAt = { $gte: start, $lt: end };
      } catch (e) {
        throw new ApiError(e instanceof Error ? e.message : "Invalid date range.", 422);
      }
    } else if (period === "today") {
      const { start, end } = getTodayRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    } else if (period === "yesterday") {
      const { start, end } = getYesterdayRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    } else if (period === "week") {
      const { start, end } = getLast7DaysRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    } else if (period === "month") {
      const { start, end } = getThisMonthRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    }

    const sort = sp.get("sort") === "oldest" ? 1 : -1;

    if (sp.get("format") === "csv") {
      if (session.role !== "owner") throw new ApiError("Only the owner can export entries.", 403);
      const all = await Entry.find(filter)
        .sort({ createdAt: sort })
        .populate({
          path: "createdBy",
          model: User,
          select: "name role",
        })
        .lean();
      const header = [
        "Entry ID", "User Name", "User Role", "Service", "Form Name", "Amount (INR)",
        "Payment Method", "Partner Share (INR)", "Owner Share (INR)", "Date", "Time",
      ];
      const rows = all.map((e) => {
        const creator = e.createdBy as unknown as { name?: string } | null;
        return [
          e._id.toString(),
          creator?.name ?? "",
          e.createdByRole,
          e.serviceName,
          e.formName ?? "",
          (e.amount / 100).toFixed(2),
          (e.paymentMethod ?? "").toUpperCase(),
          (e.partnerShare / 100).toFixed(2),
          (e.ownerShare / 100).toFixed(2),
          formatDateIST(e.createdAt),
          formatTimeIST(e.createdAt),
        ];
      });
      const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="entries-export.csv"',
        },
      });
    }

    const parsedPage = parseInt(sp.get("page") ?? "1", 10);
    const parsedLimit = parseInt(sp.get("limit") ?? "20", 10);
    const parsedOffset = parseInt(sp.get("offset") ?? "", 10);
    const page = Math.max(1, Number.isNaN(parsedPage) ? 1 : parsedPage);
    const limit = Math.min(100, Math.max(1, Number.isNaN(parsedLimit) ? 20 : parsedLimit));
    const skip = !Number.isNaN(parsedOffset) && parsedOffset >= 0
      ? parsedOffset
      : (page - 1) * limit;

    const projection =
      session.role === "worker"
        ? "-partnerShare -ownerShare -partnerSharePercentageSnapshot -serviceTypeSnapshot"
        : undefined;

    const [entries, summaryAgg] = await Promise.all([
      Entry.find(filter, projection)
        .sort({ createdAt: sort })
        .skip(skip)
        .limit(limit)
        .populate({
          path: "createdBy",
          model: User,
          select: "name role",
        })
        .lean(),
      Entry.aggregate([
        { $match: filter },
        {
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
            partnerShare: { $sum: "$partnerShare" },
            ownerShare: { $sum: "$ownerShare" },
          },
        },
      ]),
    ]);

    const agg = summaryAgg[0] ?? {
      totalEntries: 0,
      totalAmount: 0,
      cashAmount: 0,
      upiAmount: 0,
      partnerShare: 0,
      ownerShare: 0,
    };

    const summary =
      session.role === "worker"
        ? {
          totalEntries: agg.totalEntries,
          totalAmount: agg.totalAmount,
          cashAmount: agg.cashAmount,
          upiAmount: agg.upiAmount,
        }
        : {
          totalEntries: agg.totalEntries,
          totalAmount: agg.totalAmount,
          cashAmount: agg.cashAmount,
          upiAmount: agg.upiAmount,
          partnerShare: agg.partnerShare,
          ownerShare: agg.ownerShare,
        };

    const total = agg.totalEntries;

    return NextResponse.json({
      entries,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      summary,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * POST /api/entries
 * Partner or worker only. All financial math happens here, on the server.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(["partner", "worker"]);
    await dbConnect();

    const body = await req.json();
    const parsed = createEntrySchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
    }
    const { serviceId, formName, amount, paymentMethod } = parsed.data;
    assertValidObjectId(serviceId, "service ID");

    const service = await Service.findOne({ _id: serviceId, shopId: session.shopId });
    if (!service) throw new ApiError("Service not found.", 404);
    if (!service.isActive) throw new ApiError("This service is inactive and cannot be used for new entries.", 400);

    const allowedMethods = service.allowedPaymentMethods?.length ? service.allowedPaymentMethods : ["cash", "upi"];
    if (!allowedMethods.includes(paymentMethod)) {
      throw new ApiError("This payment method is not enabled for the selected service.", 422);
    }

    const amountPaise = rupeesToPaise(amount);
    const { partnerShare, ownerShare } = calculateShares(
      amountPaise,
      service.serviceType,
      session.role as "partner" | "worker",
      service.partnerSharePercentage
    );

    const entry = await Entry.create({
      shopId: session.shopId,
      createdBy: session.userId,
      createdByRole: session.role === "partner" ? "partner" : "worker",
      serviceId: service._id,
      serviceName: service.serviceName,
      serviceTypeSnapshot: service.serviceType,
      partnerSharePercentageSnapshot: service.partnerSharePercentage,
      formName: formName || undefined,
      paymentMethod,
      amount: amountPaise,
      partnerShare,
      ownerShare,
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

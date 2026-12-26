import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Expense, { EXPENSE_CATEGORIES } from "@/models/Expense";
import User from "@/models/User";
import { createExpenseSchema } from "@/lib/validations/expense";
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
    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const filter: Record<string, unknown> = { shopId };

    if (session.role === "owner") {
      const userId = sp.get("userId");
      const role = sp.get("role");
      if (userId) {
        assertValidObjectId(userId, "user ID");
        filter.userId = new mongoose.Types.ObjectId(userId);
      }
      if (role === "partner" || role === "worker") {
        filter.createdByRole = role;
      }
    } else {
      // Strict isolation: partner and worker can only ever read their own expenses.
      filter.userId = new mongoose.Types.ObjectId(session.userId);
    }

    const category = sp.get("category");
    if (category && (EXPENSE_CATEGORIES as readonly string[]).includes(category)) {
      filter.category = category;
    }

    const paymentMethod = sp.get("paymentMethod");
    if (paymentMethod === "cash" || paymentMethod === "upi") {
      filter.paymentMethod = paymentMethod;
    }

    const search = sp.get("search")?.trim();
    if (search) {
      const safe = escapeRegex(search);
      const orClauses: Record<string, unknown>[] = [
        { title: { $regex: safe, $options: "i" } },
        { category: { $regex: safe, $options: "i" } },
        { description: { $regex: safe, $options: "i" } },
      ];
      if (session.role === "owner") {
        orClauses.push(
          { createdByName: { $regex: safe, $options: "i" } },
          { createdByUsername: { $regex: safe, $options: "i" } }
        );
      }
      filter.$or = orClauses;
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
      if (session.role !== "owner") {
        throw new ApiError("Only the owner can export shop expenses.", 403);
      }
      const all = await Expense.find(filter).sort({ createdAt: sort }).lean();
      const header = [
        "Expense ID",
        "Title",
        "Category",
        "Description",
        "Amount (INR)",
        "Payment Method",
        "Created By",
        "Username",
        "Role",
        "Date",
        "Time",
      ];
      const rows = all.map((e) => [
        e._id.toString(),
        e.title,
        e.category,
        e.description ?? "",
        (e.amount / 100).toFixed(2),
        e.paymentMethod.toUpperCase(),
        e.createdByName,
        e.createdByUsername,
        e.createdByRole,
        formatDateIST(e.createdAt),
        formatTimeIST(e.createdAt),
      ]);
      const csv = [header, ...rows]
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        .join("\n");

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="expenses-export.csv"',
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

    const [expenses, summaryAgg] = await Promise.all([
      Expense.find(filter)
        .sort({ createdAt: sort })
        .skip(skip)
        .limit(limit)
        .lean(),
      Expense.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: "$amount" },
            cashAmount: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiAmount: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] ?? {
      totalAmount: 0,
      cashAmount: 0,
      upiAmount: 0,
      count: 0,
    };

    const total = summary.count;

    return NextResponse.json({
      expenses,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      summary: {
        totalAmount: summary.totalAmount,
        cashAmount: summary.cashAmount,
        upiAmount: summary.upiAmount,
        count: summary.count,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(["partner", "worker"]);
    await dbConnect();

    const body = await req.json();
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid expense input.", 422);
    }

    const user = await User.findById(session.userId)
      .select("name username mobile role shopId isActive")
      .lean();

    if (!user || !user.isActive) {
      throw new ApiError("Your account is inactive or unavailable.", 403);
    }
    if (user.shopId.toString() !== session.shopId) {
      throw new ApiError("Invalid shop context.", 403);
    }
    if (user.role !== "partner" && user.role !== "worker") {
      throw new ApiError("Only partners and workers can record expenses.", 403);
    }

    const amountPaise = rupeesToPaise(parsed.data.amount);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new ApiError("Expense amount must be at least ₹0.01.", 422);
    }

    const { category, customCategory, description, paymentMethod } = parsed.data;
    const title = category === "Other" ? customCategory!.trim() : category;

    const expense = await Expense.create({
      shopId: user.shopId,
      userId: user._id,
      createdByName: user.name,
      createdByUsername: user.username ?? user.mobile,
      createdByRole: user.role,
      category,
      title,
      description: description ? description.trim() : undefined,
      amount: amountPaise,
      paymentMethod,
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

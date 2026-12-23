import { NextRequest, NextResponse } from "next/server";
import Shop from "@/models/Shop";
import Expense from "@/models/Expense";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { updateUserSchema } from "@/lib/validations/user";
import Entry from "@/models/Entry";
import { getTodayRangeIST, getThisMonthRangeIST } from "@/lib/date-utils";

import {
  requireSession,
  handleApiError,
  ApiError,
  assertSameShop,
  assertValidObjectId,
} from "@/lib/permissions";

// GET: Admin only.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);

    const { id } = await params;

    assertValidObjectId(id, "user ID");

    await dbConnect();

    const user = await User.findById(id).lean();

    if (!user) {
      throw new ApiError("User not found.", 404);
    }

    assertSameShop(session, user.shopId.toString());

    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();

    const sumGroup = {
      $group: {
        _id: null,
        total: { $sum: "$amount" },
        cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
        upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
      },
    };
    const [shop, entryFacetRes, expenseFacetRes] = await Promise.all([
      Shop.findById(user.shopId).select("shopName").lean(),
      Entry.aggregate([
        {
          $match: {
            shopId: user.shopId,
            createdBy: user._id,
            createdAt: { $gte: monthStart, $lt: monthEnd },
          },
        },
        {
          $facet: {
            today: [{ $match: { createdAt: { $gte: todayStart, $lt: todayEnd } } }, sumGroup],
            month: [sumGroup],
          },
        },
      ]),
      Expense.aggregate([
        {
          $match: {
            shopId: user.shopId,
            userId: user._id,
            createdAt: { $gte: monthStart, $lt: monthEnd },
          },
        },
        {
          $facet: {
            today: [{ $match: { createdAt: { $gte: todayStart, $lt: todayEnd } } }, sumGroup],
            month: [sumGroup],
          },
        },
      ]),
    ]);

    const todayAgg: { total: number; cash: number; upi: number }[] =
      entryFacetRes[0]?.today ?? [];
    const monthAgg: { total: number; cash: number; upi: number }[] =
      entryFacetRes[0]?.month ?? [];
    const todayExpenseAgg: { total: number; cash: number; upi: number }[] =
      expenseFacetRes[0]?.today ?? [];
    const monthExpenseAgg: { total: number; cash: number; upi: number }[] =
      expenseFacetRes[0]?.month ?? [];

    return NextResponse.json({
      user: {
        ...user,
        shopName: shop?.shopName ?? "—",
        todayCollection: todayAgg[0]?.total ?? 0,
        todayCashCollection: todayAgg[0]?.cash ?? 0,
        todayUpiCollection: todayAgg[0]?.upi ?? 0,
        thisMonthCollection: monthAgg[0]?.total ?? 0,
        thisMonthCashCollection: monthAgg[0]?.cash ?? 0,
        thisMonthUpiCollection: monthAgg[0]?.upi ?? 0,
        thisMonthExpense: monthExpenseAgg[0]?.total ?? 0,
        todayExpense: todayExpenseAgg[0]?.total ?? 0,
        todayCashExpense: todayExpenseAgg[0]?.cash ?? 0,
        todayUpiExpense: todayExpenseAgg[0]?.upi ?? 0,
        thisMonthCashExpense: monthExpenseAgg[0]?.cash ?? 0,
        thisMonthUpiExpense: monthExpenseAgg[0]?.upi ?? 0,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// PATCH: Admin only - update partner or worker.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);

    const { id } = await params;

    assertValidObjectId(id, "user ID");

    await dbConnect();

    const user = await User.findById(id);

    if (!user) {
      throw new ApiError("User not found.", 404);
    }

    assertSameShop(session, user.shopId.toString());

    if (user.role === "owner") {
      throw new ApiError(
        "Cannot modify the owner account here.",
        403
      );
    }

    const body = await req.json();

    const parsed = updateUserSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    if (parsed.data.username) {
      const username = parsed.data.username.toLowerCase();

      const taken = await User.findOne({
        username,
        _id: { $ne: user._id },
      }).lean();

      if (taken) {
        throw new ApiError(
          "This username is already taken.",
          409
        );
      }

      parsed.data.username = username;
    }

    Object.assign(user, parsed.data);

    await user.save();

    const { password: _pw, ...safeUser } = user.toObject();

    return NextResponse.json({ user: safeUser });
  } catch (err) {
    return handleApiError(err);
  }
}
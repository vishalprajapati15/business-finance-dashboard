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

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);

    const { id } = await params;

    assertValidObjectId(id, "user ID");

    await dbConnect();

    const user = await User.findOne({ _id: id, shopId: session.shopId }).lean();

    if (!user) {
      throw new ApiError("User not found.", 404);
    }

    assertSameShop(session, user.shopId.toString());

    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();

    const entryGroup = {
      $group: {
        _id: null,
        total: { $sum: "$amount" },
        count: { $sum: 1 },
        cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
        upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
        ownerShare: { $sum: "$ownerShare" },
        ownerCashShare: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$ownerShare", 0] } },
        ownerUpiShare: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$ownerShare", 0] } },
        partnerShare: { $sum: "$partnerShare" },
        partnerCashShare: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$partnerShare", 0] } },
        partnerUpiShare: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$partnerShare", 0] } },
      },
    };

    const expenseGroup = {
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
            today: [{ $match: { createdAt: { $gte: todayStart, $lt: todayEnd } } }, entryGroup],
            month: [entryGroup],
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
            today: [{ $match: { createdAt: { $gte: todayStart, $lt: todayEnd } } }, expenseGroup],
            month: [expenseGroup],
          },
        },
      ]),
    ]);

    type EntryAggRow = {
      total: number;
      count: number;
      cash: number;
      upi: number;
      ownerShare: number;
      ownerCashShare: number;
      ownerUpiShare: number;
      partnerShare: number;
      partnerCashShare: number;
      partnerUpiShare: number;
    };
    type ExpenseAggRow = { total: number; cash: number; upi: number };

    const todayAgg: EntryAggRow | undefined = entryFacetRes[0]?.today?.[0];
    const monthAgg: EntryAggRow | undefined = entryFacetRes[0]?.month?.[0];
    const todayExpenseAgg: ExpenseAggRow | undefined = expenseFacetRes[0]?.today?.[0];
    const monthExpenseAgg: ExpenseAggRow | undefined = expenseFacetRes[0]?.month?.[0];

    return NextResponse.json({
      user: {
        ...user,
        shopName: shop?.shopName ?? "—",
        todayCollection: todayAgg?.total ?? 0,
        todayEntriesCount: todayAgg?.count ?? 0,
        todayCashCollection: todayAgg?.cash ?? 0,
        todayUpiCollection: todayAgg?.upi ?? 0,
        todayOwnerShare: todayAgg?.ownerShare ?? 0,
        todayOwnerCashShare: todayAgg?.ownerCashShare ?? 0,
        todayOwnerUpiShare: todayAgg?.ownerUpiShare ?? 0,
        todayPartnerShare: todayAgg?.partnerShare ?? 0,
        todayPartnerCashShare: todayAgg?.partnerCashShare ?? 0,
        todayPartnerUpiShare: todayAgg?.partnerUpiShare ?? 0,
        thisMonthCollection: monthAgg?.total ?? 0,
        thisMonthEntriesCount: monthAgg?.count ?? 0,
        thisMonthCashCollection: monthAgg?.cash ?? 0,
        thisMonthUpiCollection: monthAgg?.upi ?? 0,
        thisMonthOwnerShare: monthAgg?.ownerShare ?? 0,
        thisMonthOwnerCashShare: monthAgg?.ownerCashShare ?? 0,
        thisMonthOwnerUpiShare: monthAgg?.ownerUpiShare ?? 0,
        thisMonthPartnerShare: monthAgg?.partnerShare ?? 0,
        thisMonthPartnerCashShare: monthAgg?.partnerCashShare ?? 0,
        thisMonthPartnerUpiShare: monthAgg?.partnerUpiShare ?? 0,
        thisMonthExpense: monthExpenseAgg?.total ?? 0,
        todayExpense: todayExpenseAgg?.total ?? 0,
        todayCashExpense: todayExpenseAgg?.cash ?? 0,
        todayUpiExpense: todayExpenseAgg?.upi ?? 0,
        thisMonthCashExpense: monthExpenseAgg?.cash ?? 0,
        thisMonthUpiExpense: monthExpenseAgg?.upi ?? 0,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);

    const { id } = await params;

    assertValidObjectId(id, "user ID");

    await dbConnect();

    const user = await User.findOne({ _id: id, shopId: session.shopId });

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
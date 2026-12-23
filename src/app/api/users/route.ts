import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import Entry from "@/models/Entry";
import { getTodayRangeIST, getThisMonthRangeIST } from "@/lib/date-utils";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { createUserSchema } from "@/lib/validations/user";
import { hashPassword } from "@/lib/auth";

import {
  requireSession,
  handleApiError,
  ApiError,
} from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);

    await dbConnect();

    const role = req.nextUrl.searchParams.get("role");
    const shopId = new mongoose.Types.ObjectId(session.shopId);

    const filter: Record<string, unknown> = {
      shopId: session.shopId,
      role: { $in: ["partner", "worker"] },
    };

    if (role === "partner" || role === "worker") {
      filter.role = role;
    }

    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();

    const [users, entryFacetRes] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).lean(),
      Entry.aggregate([
        { $match: { shopId, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $facet: {
            today: [
              { $match: { createdAt: { $gte: todayStart, $lt: todayEnd } } },
              { $group: { _id: "$createdBy", total: { $sum: "$amount" } } },
            ],
            month: [
              { $group: { _id: "$createdBy", total: { $sum: "$amount" } } },
            ],
          },
        },
      ]),
    ]);

    const todayAgg: { _id: mongoose.Types.ObjectId; total: number }[] =
      entryFacetRes[0]?.today ?? [];
    const monthAgg: { _id: mongoose.Types.ObjectId; total: number }[] =
      entryFacetRes[0]?.month ?? [];

    const todayMap = new Map(todayAgg.map((r) => [r._id.toString(), r.total]));
    const monthMap = new Map(monthAgg.map((r) => [r._id.toString(), r.total]));

    const enrichedUsers = users.map((u) => {
      const id = u._id.toString();
      return {
        ...u,
        todayCollection: todayMap.get(id) ?? 0,
        thisMonthCollection: monthMap.get(id) ?? 0,
      };
    });

    return NextResponse.json({ users: enrichedUsers });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST: Admin only - create partner or worker.
export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);

    await dbConnect();

    const body = await req.json();

    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    const {
      name,
      mobile,
      username,
      email,
      password,
      address,
      role,
    } = parsed.data;

    const normalizedUsername = username.toLowerCase();

    const existing = await User.findOne({
      $or: [
        { mobile },
        { username: normalizedUsername },
      ],
    }).lean();

    if (existing) {
      throw new ApiError(
        existing.mobile === mobile
          ? "This mobile number is already registered."
          : "This username is already taken.",
        409
      );
    }

    const hashed = await hashPassword(password);

    const user = await User.create({
      name,
      mobile,
      username: normalizedUsername,
      email,
      address,
      role,
      password: hashed,
      shopId: session.shopId,
      isActive: true,
    });

    const { password: _pw, ...safeUser } = user.toObject();

    return NextResponse.json(
      { user: safeUser },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
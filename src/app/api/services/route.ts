import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import Entry from "@/models/Entry";
import { getThisMonthRangeIST } from "@/lib/date-utils";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import { serviceSchema } from "@/lib/validations/service";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

// GET: any authenticated role. Owner sees all services (optionally filtered),
// partner/worker only ever see active services (for the entry-creation dropdown).
export async function GET(req: NextRequest) {
  try {
    const session = await requireSession();
    await dbConnect();

    const activeOnly = req.nextUrl.searchParams.get("activeOnly");
    const filter: Record<string, unknown> = { shopId: session.shopId };

    if (session.role !== "owner" || activeOnly === "true") {
      filter.isActive = true;
    }

    const services = await Service.find(filter).sort({ createdAt: -1 }).lean();

    if (session.role === "owner") {
      return NextResponse.json({ services });
    }

    const { start, end } = getThisMonthRangeIST();
    const usage = await Entry.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      {
        $match: {
          shopId: new mongoose.Types.ObjectId(session.shopId),
          createdBy: new mongoose.Types.ObjectId(session.userId),
          createdAt: { $gte: start, $lt: end },
        },
      },
      { $group: { _id: "$serviceId", count: { $sum: 1 } } },
    ]);
    const scores = new Map<string, number>();
    for (const u of usage) scores.set(u._id.toString(), u.count);

    const ranked = services
      .map((s) => ({ ...s, usageScore: scores.get(String(s._id)) ?? 0 }))
      .sort(
        (a, b) =>
          b.usageScore - a.usageScore ||
          a.serviceName.localeCompare(b.serviceName, "en", { sensitivity: "base", numeric: true })
      );

    return NextResponse.json({ services: ranked });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);
    await dbConnect();

    const body = await req.json();
    const parsed = serviceSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
    }

    const service = await Service.create({ ...parsed.data, shopId: session.shopId });
    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
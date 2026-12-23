import { NextRequest, NextResponse } from "next/server";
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
    return NextResponse.json({ services });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST: owner only.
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

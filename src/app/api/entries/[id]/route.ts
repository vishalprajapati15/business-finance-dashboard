import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Service from "@/models/Service";
import User from "@/models/User";
import { updateEntrySchema } from "@/lib/validations/entry";
import { calculateShares } from "@/lib/calculations";
import { rupeesToPaise } from "@/lib/utils";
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
    const session = await requireSession();
    const { id } = await params;

    assertValidObjectId(id, "entry ID");

    await dbConnect();

    const projection =
      session.role === "worker"
        ? "-partnerShare -ownerShare -partnerSharePercentageSnapshot -serviceTypeSnapshot"
        : undefined;

    const entry = await Entry.findById(id, projection)
      .populate({
        path: "createdBy",
        model: User,
        select: "name role",
      })
      .lean();

    if (!entry) {
      throw new ApiError("Entry not found.", 404);
    }

    assertSameShop(session, entry.shopId.toString());

    const creator = entry.createdBy as unknown as {
      _id?: { toString(): string };
    } | null;

    if (
      session.role !== "owner" &&
      creator?._id?.toString() !== session.userId
    ) {
      throw new ApiError(
        "You do not have permission to view this entry.",
        403
      );
    }

    return NextResponse.json({ entry });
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
    assertValidObjectId(id, "entry ID");
    await dbConnect();

    const entry = await Entry.findById(id);
    if (!entry) {
      throw new ApiError("Entry not found.", 404);
    }

    assertSameShop(session, entry.shopId.toString());

    const body = await req.json();
    const parsed = updateEntrySchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid entry update input.", 422);
    }

    if (parsed.data.serviceId !== undefined && parsed.data.serviceId !== entry.serviceId.toString()) {
      assertValidObjectId(parsed.data.serviceId, "service ID");
      const service = await Service.findOne({ _id: parsed.data.serviceId, shopId: session.shopId });
      if (!service) throw new ApiError("Service not found.", 404);
      entry.serviceId = service._id;
      entry.serviceName = service.serviceName;
      entry.serviceTypeSnapshot = service.serviceType;
      entry.partnerSharePercentageSnapshot = service.partnerSharePercentage;
    }

    if (parsed.data.formName !== undefined) {
      entry.formName = parsed.data.formName.trim() || undefined;
    }

    if (parsed.data.paymentMethod !== undefined) {
      entry.paymentMethod = parsed.data.paymentMethod;
    }

    if (parsed.data.amount !== undefined) {
      const nextAmountPaise = rupeesToPaise(parsed.data.amount);
      if (!Number.isInteger(nextAmountPaise) || nextAmountPaise <= 0) {
        throw new ApiError("Amount must be at least ₹0.01.", 422);
      }
      entry.amount = nextAmountPaise;
    }

    // Recalculate authoritative shares on the server.
    const { partnerShare, ownerShare } = calculateShares(
      entry.amount,
      entry.serviceTypeSnapshot,
      entry.createdByRole,
      entry.partnerSharePercentageSnapshot
    );
    entry.partnerShare = partnerShare;
    entry.ownerShare = ownerShare;

    await entry.save();
    await entry.populate({ path: "createdBy", model: User, select: "name role" });

    return NextResponse.json({ entry: entry.toObject() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);
    const { id } = await params;
    assertValidObjectId(id, "entry ID");
    await dbConnect();

    const entry = await Entry.findById(id);
    if (!entry) {
      throw new ApiError("Entry not found.", 404);
    }

    assertSameShop(session, entry.shopId.toString());

    await entry.deleteOne();

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import { serviceSchema } from "@/lib/validations/service";
import { requireSession, handleApiError, ApiError, assertSameShop, assertValidObjectId } from "@/lib/permissions";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);
    const { id } = await params;
    assertValidObjectId(id, "service ID");
    await dbConnect();

    const service = await Service.findById(id);
    if (!service) throw new ApiError("Service not found.", 404);
    assertSameShop(session, service.shopId.toString());

    const body = await req.json();
    const parsed = serviceSchema.partial().safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
    }

    Object.assign(service, parsed.data);
    await service.save();

    return NextResponse.json({ service });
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
    assertValidObjectId(id, "service ID");
    await dbConnect();

    const service = await Service.findById(id);
    if (!service) throw new ApiError("Service not found.", 404);
    assertSameShop(session, service.shopId.toString());

    // Soft-delete: entries reference this service, so we deactivate rather
    // than hard-delete to keep historical entries intact and queryable.
    service.isActive = false;
    await service.save();

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}

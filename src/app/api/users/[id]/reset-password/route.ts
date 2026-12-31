import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { resetPasswordSchema } from "@/lib/validations/user";
import { hashPassword } from "@/lib/auth";
import { requireSession, handleApiError, ApiError, assertSameShop, assertValidObjectId } from "@/lib/permissions";

// POST: owner only - reset a partner/worker's password.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);
    const { id } = await params;
    assertValidObjectId(id, "user ID");
    await dbConnect();

    const user = await User.findOne({ _id: id, shopId: session.shopId });
    if (!user) throw new ApiError("User not found.", 404);
    assertSameShop(session, user.shopId.toString());
    if (user.role === "owner") throw new ApiError("Cannot reset the owner's own password here.", 403);

    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
    }

    user.password = await hashPassword(parsed.data.password);
    await user.save();

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}

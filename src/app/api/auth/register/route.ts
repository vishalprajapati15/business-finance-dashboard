import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import Shop from "@/models/Shop";
import { registerOwnerSchema } from "@/lib/validations/auth";
import { hashPassword, signSession, sessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth";
import { handleApiError, ApiError } from "@/lib/permissions";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    // Only allow owner self-registration if no owner exists yet.
    // const existingOwner = await User.findOne({ role: "owner" }).lean();
    // if (existingOwner) {
    //   throw new ApiError(
    //     "An owner account already exists for this application. Public owner registration is disabled.",
    //     403
    //   );
    // }

    const body = await req.json();
    const parsed = registerOwnerSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
    }
    const { name, email, shopName, mobile, password } = parsed.data;

    const mobileTaken = await User.findOne({ mobile }).lean();
    if (mobileTaken) {
      throw new ApiError("This mobile number is already registered.", 409);
    }

    const hashed = await hashPassword(password);

    // Create owner first (shopId attached after shop creation), then the shop.
    const owner = await User.create({
      name,
      email,
      mobile,
      password: hashed,
      role: "owner",
      isActive: true,
      username: mobile,
      shopId: new mongoose.Types.ObjectId(),
    });

    const shop = await Shop.create({ shopName, ownerId: owner._id });

    owner.shopId = shop._id;
    await owner.save();

    const token = await signSession({
      userId: owner._id.toString(),
      shopId: shop._id.toString(),
      role: "owner",
      name: owner.name,
      mobile: owner.mobile,
      username: owner.username ?? owner.mobile,
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);

    return NextResponse.json({
      user: { id: owner._id.toString(), name: owner.name, role: "owner" },
    });
  } catch (err) {
    console.error("❌ REGISTER API ERROR:");

    if (err instanceof Error) {
      console.error("Message:", err.message);
      console.error("Name:", err.name);
      console.error("Stack:", err.stack);
    } else {
      console.error(err);
    }

    return handleApiError(err);
  }
}

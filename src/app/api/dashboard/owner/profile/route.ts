import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import Shop from "@/models/Shop";
import {
  signSession,
  sessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import {
  requireSession,
  handleApiError,
  ApiError,
} from "@/lib/permissions";
import { updateOwnerProfileSchema } from "@/lib/validations/user";

export async function GET() {
  try {
    const session = await requireSession(["owner"]);

    await dbConnect();

    const [user, shop] = await Promise.all([
      User.findById(session.userId)
        .select("name email mobile address shopId isActive username")
        .lean(),
      Shop.findById(session.shopId).select("shopName").lean(),
    ]);

    if (!user || !user.isActive) {
      throw new ApiError("Account not found or inactive.", 404);
    }

    return NextResponse.json({
      profile: {
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        address: user.address ?? "",
        shopName: shop?.shopName ?? "",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);

    const body = await req.json();
    const parsed = updateOwnerProfileSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    const { name, email, mobile, address, shopName } = parsed.data;

    await dbConnect();

    const user = await User.findById(session.userId);
    if (!user || !user.isActive || user.role !== "owner") {
      throw new ApiError("You do not have permission to perform this action.", 403);
    }

    const mobileTaken = await User.findOne({
      mobile,
      _id: { $ne: user._id },
    }).lean();

    if (mobileTaken) {
      throw new ApiError("This mobile number is already registered.", 409);
    }

    user.name = name;
    user.email = email.toLowerCase();
    user.mobile = mobile;
    user.address = address ?? "";
    await user.save();

    const shop = await Shop.findOneAndUpdate(
      { _id: user.shopId, ownerId: user._id },
      { $set: { shopName } },
      { new: true }
    );

    if (!shop) {
      throw new ApiError("Shop not found.", 404);
    }

    const token = await signSession({
      userId: user._id.toString(),
      shopId: user.shopId.toString(),
      role: user.role,
      name: user.name,
      mobile: user.mobile,
      ...(user.username ? { username: user.username } : {}),
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);

    revalidateTag("shop-name", { expire: 0 });

    return NextResponse.json({
      profile: {
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        address: user.address ?? "",
        shopName: shop.shopName,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
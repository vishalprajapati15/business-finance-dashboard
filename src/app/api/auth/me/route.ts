import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  await dbConnect();
  const user = await User.findById(session.userId)
    .select("role shopId name mobile username isActive")
    .lean();

  if (!user || !user.isActive) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      userId: user._id.toString(),
      shopId: user.shopId.toString(),
      role: user.role,
      name: user.name,
      mobile: user.mobile,
      ...(user.username ? { username: user.username } : {}),
    },
  });
}
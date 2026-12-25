import { redirect } from "next/navigation";
import { requirePageRole } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import Shop from "@/models/Shop";
import { OwnerProfileForm } from "@/components/forms/owner-profile-form";

export default async function OwnerProfilePage() {

  const session = await requirePageRole("owner");

  await dbConnect();

  const [user, shop] = await Promise.all([
    User.findById(session.userId)
      .select("name email mobile address")
      .lean(),
    Shop.findById(session.shopId).select("shopName").lean(),
  ]);

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-title text-xl font-semibold text-on-surface md:text-2xl">
          Profile Settings
        </h1>
        <p className="text-sm text-muted-text">
          Manage your account details and shop information.
        </p>
      </div>

      <OwnerProfileForm
        initialValues={{
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          address: user.address ?? "",
          shopName: shop?.shopName ?? "",
        }}
      />
    </div>
  );
}
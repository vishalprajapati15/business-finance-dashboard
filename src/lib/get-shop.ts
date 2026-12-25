import { cache } from "react";
import { unstable_cache } from "next/cache";
import dbConnect from "@/lib/mongodb";
import Shop from "@/models/Shop";

const fetchShopNameCached = unstable_cache(
  async (shopId: string): Promise<string> => {
    await dbConnect();
    const shop = await Shop.findById(shopId).select("shopName").lean();
    return shop?.shopName ?? "Cafe Dashboard";
  },
  ["shop-name"],
  { revalidate: 300, tags: ["shop-name"] }
);

export const getShopName = cache(async (shopId: string): Promise<string> => {
  try {
    return await fetchShopNameCached(shopId);
  } catch (error) {
    console.error("Failed to fetch shop name:", error);
    return "Cafe Dashboard";
  }
});
import crypto from "crypto";

export function buildReportMeta(params: {
  type: "DS" | "PE";
  shopName: string;
  dateKey: string;
  ownerKey: string; // shopId + userId
}) {
  const { type, shopName, dateKey, ownerKey } = params;
  const initials =
    shopName.split(/\s+/).map((w) => w[0]).join("").replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase() || "BB";
  const hash = crypto
    .createHash("sha256")
    .update(`${type}:${dateKey}:${ownerKey}`)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();

  return {
    reportId: `${initials}-${type}-${dateKey.replace(/-/g, "")}-${hash}`,
    generatedAt:
      new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " IST",
  };
}

export type ReportMeta = ReturnType<typeof buildReportMeta>;

export function formatDateKey(dateKey: string): string {
  return new Date(`${dateKey}T00:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
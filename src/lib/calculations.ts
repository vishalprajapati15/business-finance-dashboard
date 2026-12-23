import type { ServiceType } from "@/models/Service";
import type { UserRole } from "@/models/User";

export interface ShareResult {
  partnerShare: number;
  ownerShare: number;
}

/**
 * Single source of truth for revenue-sharing math. Always operates on
 * integer paise to avoid floating-point drift. This must only ever be
 * called on the server (API routes / server actions) - never trust a
 * client-submitted share value.
 *
 * Business rules:
 * - Worker entries: 100% to owner, regardless of service type.
 * - Partner + shared service: split by partnerSharePercentage (default 50).
 * - Partner + non-shared service: 100% to owner.
 */
export function calculateShares(
  amountPaise: number,
  serviceType: ServiceType,
  creatorRole: Extract<UserRole, "partner" | "worker">,
  partnerSharePercentage: number
): ShareResult {
  if (!Number.isInteger(amountPaise) || amountPaise < 0) {
    throw new Error("amountPaise must be a non-negative integer");
  }

  if (creatorRole === "worker") {
    return { partnerShare: 0, ownerShare: amountPaise };
  }

  // creatorRole === "partner"
  if (serviceType === "non-shared") {
    return { partnerShare: 0, ownerShare: amountPaise };
  }

  // shared service, partner-created
  const pct = Math.min(100, Math.max(0, partnerSharePercentage));
  const partnerShare = Math.round((amountPaise * pct) / 100);
  const ownerShare = amountPaise - partnerShare;
  return { partnerShare, ownerShare };
}

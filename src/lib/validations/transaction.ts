import { z } from "zod";

export const TRANSACTION_TYPES = ["cash_to_upi", "paybingo"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const CHARGE_PAYMENT_METHODS = ["cash", "upi"] as const;
export type ChargePaymentMethod = (typeof CHARGE_PAYMENT_METHODS)[number];

/**
 * Cash to UPI charge rules:
 * - Below ₹5,000 (< 500000 paise): 2%
 * - ₹5,000 or above (>= 500000 paise): 1.2%
 */
export const CASH_TO_UPI_THRESHOLD_RUPEES = 5000;
export const CASH_TO_UPI_THRESHOLD_PAISE = 5000 * 100;
export const CASH_TO_UPI_RATE_LOW = 0.02;
export const CASH_TO_UPI_RATE_HIGH = 0.012;

/**
 * PayBingo charge rules:
 * - Amount <= ₹1,000 (<= 100000 paise): minimum ₹10 (1000 paise)
 * - Amount > ₹1,000: round UP to next multiple of ₹1,000, then 1% of rounded amount
 */
export const PAYBINGO_MIN_THRESHOLD_RUPEES = 1000;
export const PAYBINGO_MIN_THRESHOLD_PAISE = 1000 * 100;
export const PAYBINGO_MIN_CHARGE_RUPEES = 10;
export const PAYBINGO_MIN_CHARGE_PAISE = 10 * 100;
export const PAYBINGO_RATE = 0.01;

export function calculateCashToUpiChargeRupees(amountRupees: number): number {
  if (!Number.isFinite(amountRupees) || amountRupees <= 0) return 0;
  const rate =
    amountRupees < CASH_TO_UPI_THRESHOLD_RUPEES
      ? CASH_TO_UPI_RATE_LOW
      : CASH_TO_UPI_RATE_HIGH;
  return Math.round(amountRupees * rate * 100) / 100;
}

export function calculateCashToUpiChargePaise(amountPaise: number): number {
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) return 0;
  const rate =
    amountPaise < CASH_TO_UPI_THRESHOLD_PAISE
      ? CASH_TO_UPI_RATE_LOW
      : CASH_TO_UPI_RATE_HIGH;
  return Math.round(amountPaise * rate);
}

export function calculatePayBingoChargeRupees(amountRupees: number): number {
  if (!Number.isFinite(amountRupees) || amountRupees <= 0) return 0;
  if (amountRupees <= PAYBINGO_MIN_THRESHOLD_RUPEES) {
    return PAYBINGO_MIN_CHARGE_RUPEES;
  }
  const roundedAmount = Math.ceil(amountRupees / 1000) * 1000;
  return Math.round(roundedAmount * PAYBINGO_RATE * 100) / 100;
}

export function calculatePayBingoChargePaise(amountPaise: number): number {
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) return 0;
  if (amountPaise <= PAYBINGO_MIN_THRESHOLD_PAISE) {
    return PAYBINGO_MIN_CHARGE_PAISE;
  }
  const roundedPaise = Math.ceil(amountPaise / 100000) * 100000;
  return Math.round(roundedPaise * PAYBINGO_RATE);
}

export function calculateTransactionChargeRupees(
  type: TransactionType,
  amountRupees: number
): number {
  return type === "cash_to_upi"
    ? calculateCashToUpiChargeRupees(amountRupees)
    : calculatePayBingoChargeRupees(amountRupees);
}

export function calculateTransactionChargePaise(
  type: TransactionType,
  amountPaise: number
): number {
  return type === "cash_to_upi"
    ? calculateCashToUpiChargePaise(amountPaise)
    : calculatePayBingoChargePaise(amountPaise);
}

export function getPayBingoRoundedAmountRupees(amountRupees: number): number {
  if (!Number.isFinite(amountRupees) || amountRupees <= 0) return 0;
  if (amountRupees <= PAYBINGO_MIN_THRESHOLD_RUPEES) return amountRupees;
  return Math.ceil(amountRupees / 1000) * 1000;
}

export function generateTransactionId(nowMs: number = Date.now(), suffix?: string): string {
  return suffix ? `TXN-${nowMs}-${suffix}` : `TXN-${nowMs}`;
}

export const createTransactionSchema = z
  .object({
    transactionType: z.enum(TRANSACTION_TYPES, {
      message: "Select a valid transaction type",
    }),
    amount: z.coerce
      .number({ message: "Enter a valid amount" })
      .positive("Amount must be greater than 0")
      .max(10000000, "Amount cannot exceed ₹1,00,00,000"),
    chargeMethod: z.enum(CHARGE_PAYMENT_METHODS, {
      message: "Select a charge payment method",
    }),
    charge: z.coerce
      .number({ message: "Enter a valid service charge" })
      .min(0, "Service charge cannot be negative")
      .max(1000000, "Service charge cannot exceed ₹10,00,000")
      .optional(),
    isChargeOverridden: z.boolean().optional(),
    paybingoTransactionId: z
      .string()
      .trim()
      .max(100, "PayBingo Transaction ID must be 100 characters or fewer")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (
      data.transactionType === "paybingo" &&
      (!data.paybingoTransactionId || data.paybingoTransactionId.trim().length < 2)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["paybingoTransactionId"],
        message: "PayBingo Transaction ID is required",
      });
    }
  });

export const updateTransactionSchema = z
  .object({
    amount: z.coerce
      .number({ message: "Enter a valid amount" })
      .positive("Amount must be greater than 0")
      .max(10000000, "Amount cannot exceed ₹1,00,00,000")
      .optional(),
    chargeMethod: z
      .enum(CHARGE_PAYMENT_METHODS, {
        message: "Select a charge payment method",
      })
      .optional(),
    charge: z.coerce
      .number({ message: "Enter a valid service charge" })
      .min(0, "Service charge cannot be negative")
      .max(1000000, "Service charge cannot exceed ₹10,00,000")
      .optional(),
    isChargeOverridden: z.boolean().optional(),
    paybingoTransactionId: z
      .string()
      .trim()
      .max(100, "PayBingo Transaction ID must be 100 characters or fewer")
      .optional()
      .or(z.literal("")),
  })
  .refine(
    (data) =>
      data.amount !== undefined ||
      data.chargeMethod !== undefined ||
      data.charge !== undefined ||
      data.isChargeOverridden !== undefined ||
      data.paybingoTransactionId !== undefined,
    { message: "Provide at least one field to update." }
  );

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

import mongoose from "mongoose";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import Transaction from "@/models/Transaction";
import Shop from "@/models/Shop";
import DailyShopSummary, {
  type DailySummarySource,
  type IDailyShopSummary,
} from "@/models/daily-shop-summary";
import { getCustomRangeIST, getTodayDateStrIST } from "@/lib/date-utils";

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function assertValidDateKey(dateKey: string): void {
  if (!DATE_KEY_RE.test(dateKey)) {
    throw new Error("Invalid date format. Expected YYYY-MM-DD.");
  }
}

/**
 * Computes and upserts the daily financial summary for a single shop on a given
 * IST calendar day. Calculation matches src/app/api/dashboard/owner/route.ts:
 * - totalCash = Entry cash + Transaction cash charges
 * - totalUpi  = Entry UPI  + Transaction UPI charges
 * - totalAmount = totalCash + totalUpi
 * - netCash = totalCash - cashExpense
 * - netUpi  = totalUpi  - upiExpense
 * - netAmount = netCash + netUpi
 */
export async function generateDailyShopSummary(
  shopId: mongoose.Types.ObjectId | string,
  dateKey: string = getTodayDateStrIST(),
  source: DailySummarySource = "cron"
): Promise<IDailyShopSummary> {
  assertValidDateKey(dateKey);

  const objectShopId =
    typeof shopId === "string" ? new mongoose.Types.ObjectId(shopId) : shopId;
  const { start: periodStart, end: periodEnd } = getCustomRangeIST(dateKey, dateKey);
  const dateFilter = { $gte: periodStart, $lt: periodEnd };

  const [entryAgg, expenseAgg, txnAgg] = await Promise.all([
    Entry.aggregate<{
      totalCollection: number;
      cashCollection: number;
      upiCollection: number;
    }>([
      { $match: { shopId: objectShopId, createdAt: dateFilter } },
      {
        $group: {
          _id: null,
          totalCollection: { $sum: "$amount" },
          cashCollection: {
            $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
          },
          upiCollection: {
            $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
          },
        },
      },
    ]),
    Expense.aggregate<{
      totalExpenses: number;
      cashExpenses: number;
      upiExpenses: number;
    }>([
      { $match: { shopId: objectShopId, createdAt: dateFilter } },
      {
        $group: {
          _id: null,
          totalExpenses: { $sum: "$amount" },
          cashExpenses: {
            $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
          },
          upiExpenses: {
            $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
          },
        },
      },
    ]),
    Transaction.aggregate<{
      cashToUpiAmount: number;
      paybingoAmount: number;
      totalCharge: number;
      cashCharge: number;
      upiCharge: number;
    }>([
      { $match: { shopId: objectShopId, createdAt: dateFilter } },
      {
        $group: {
          _id: null,
          cashToUpiAmount: {
            $sum: {
              $cond: [{ $eq: ["$transactionType", "cash_to_upi"] }, "$amount", 0],
            },
          },
          paybingoAmount: {
            $sum: {
              $cond: [{ $eq: ["$transactionType", "paybingo"] }, "$amount", 0],
            },
          },
          totalCharge: { $sum: "$charge" },
          cashCharge: {
            $sum: { $cond: [{ $eq: ["$chargeMethod", "cash"] }, "$charge", 0] },
          },
          upiCharge: {
            $sum: { $cond: [{ $eq: ["$chargeMethod", "upi"] }, "$charge", 0] },
          },
        },
      },
    ]),
  ]);

  const entryRow = entryAgg[0] ?? {
    totalCollection: 0,
    cashCollection: 0,
    upiCollection: 0,
  };
  const expenseRow = expenseAgg[0] ?? {
    totalExpenses: 0,
    cashExpenses: 0,
    upiExpenses: 0,
  };
  const txnRow = txnAgg[0] ?? {
    cashToUpiAmount: 0,
    paybingoAmount: 0,
    totalCharge: 0,
    cashCharge: 0,
    upiCharge: 0,
  };

  const totalCash = entryRow.cashCollection + txnRow.cashCharge;
  const totalUpi = entryRow.upiCollection + txnRow.upiCharge;
  const totalAmount = totalCash + totalUpi;

  const cashExpense = expenseRow.cashExpenses;
  const upiExpense = expenseRow.upiExpenses;
  const totalExpense = cashExpense + upiExpense;

  const netCash = totalCash - cashExpense;
  const netUpi = totalUpi - upiExpense;
  const netAmount = netCash + netUpi;

  const totalTransactionChargeCash = txnRow.cashCharge;
  const totalTransactionChargeUpi = txnRow.upiCharge;
  const totalTransactionCharge = totalTransactionChargeCash + totalTransactionChargeUpi;

  const summary = await DailyShopSummary.findOneAndUpdate(
    { shopId: objectShopId, dateKey },
    {
      $set: {
        periodStart,
        periodEnd,
        totalAmount,
        totalCash,
        totalUpi,
        netAmount,
        netCash,
        netUpi,
        totalExpense,
        cashExpense,
        upiExpense,
        totalCashToUpiAmount: txnRow.cashToUpiAmount,
        totalPaybingoAmount: txnRow.paybingoAmount,
        totalTransactionCharge,
        totalTransactionChargeCash,
        totalTransactionChargeUpi,
        snapshotAt: new Date(),
        source,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return summary;
}

export interface BatchSummaryResult {
  dateKey: string;
  totalShops: number;
  succeeded: number;
  failed: { shopId: string; shopName: string; error: string }[];
}

/**
 * Runs daily summary aggregation for every shop in the database.
 * Uses per-shop error isolation so one shop failing does not abort the rest.
 */
export async function generateDailySummariesForAllShops(
  dateKey: string = getTodayDateStrIST(),
  source: DailySummarySource = "cron"
): Promise<BatchSummaryResult> {
  assertValidDateKey(dateKey);

  const shops = await Shop.find({}).select("_id shopName").lean();
  const failed: BatchSummaryResult["failed"] = [];
  let succeeded = 0;

  for (const shop of shops) {
    try {
      await generateDailyShopSummary(shop._id, dateKey, source);
      succeeded += 1;
    } catch (err) {
      failed.push({
        shopId: shop._id.toString(),
        shopName: shop.shopName,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  return {
    dateKey,
    totalShops: shops.length,
    succeeded,
    failed,
  };
}

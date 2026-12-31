import mongoose from "mongoose";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import Transaction from "@/models/Transaction";
import Shop from "@/models/Shop";
import User from "@/models/User";
import { buildReportMeta } from "@/lib/reports/report-meta";
import DailyShopSummary, {
  type DailySummarySource,
  type IDailyShopSummary,
  type ISummaryReport,
} from "@/models/daily-shop-summary";
import { sendOwnerDailySummaryEmail } from "@/lib/emails/owner-daily-summary-email";
import { sendPartnerDailyEarningsEmail } from "@/lib/emails/partner-daily-earnings-email";
import {
  generateOwnerDailySummaryPdfBuffer,
  generatePartnerDailyEarningsPdfBuffer,
} from "@/lib/pdf-reports";
import CronJobRun from "@/models/cron-job-run";
import { getCustomRangeIST, getTodayDateStrIST, isValidCalendarDate } from "@/lib/date-utils";

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const JOB_NAME = "daily-shop-summary";
const STALE_RUN_MS = 15 * 60 * 1000; // 15 minutes

export function assertValidDateKey(dateKey: string): void {
  if (!isValidCalendarDate(dateKey)) {
    throw new Error("Invalid calendar date. Expected YYYY-MM-DD.");
  }
}

export async function generateDailyShopSummary(
  shopId: mongoose.Types.ObjectId | string,
  dateKey: string = getTodayDateStrIST(),
  source: DailySummarySource = "cron",
  session?: mongoose.ClientSession
): Promise<IDailyShopSummary> {
  assertValidDateKey(dateKey);

  const objectShopId =
    typeof shopId === "string" ? new mongoose.Types.ObjectId(shopId) : shopId;
  const { start: periodStart, end: periodEnd } = getCustomRangeIST(dateKey, dateKey);
  const dateFilter = { $gte: periodStart, $lt: periodEnd };
  const aggOptions = session ? { session } : undefined;

  const [entryAgg, expenseAgg, txnAgg] = await Promise.all([
    Entry.aggregate<{
      entryCount: number;
      totalCollection: number;
      cashCollection: number;
      upiCollection: number;
    }>(
      [
        { $match: { shopId: objectShopId, createdAt: dateFilter } },
        {
          $group: {
            _id: null,
            entryCount: { $sum: 1 },
            totalCollection: { $sum: "$amount" },
            cashCollection: {
              $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
            },
            upiCollection: {
              $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
            },
          },
        },
      ],
      aggOptions
    ),
    Expense.aggregate<{
      totalExpenses: number;
      cashExpenses: number;
      upiExpenses: number;
    }>(
      [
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
      ],
      aggOptions
    ),
    Transaction.aggregate<{
      totalTransactions: number;
      cashToUpiCount: number;
      paybingoCount: number;
      cashToUpiAmount: number;
      paybingoAmount: number;
      totalCharge: number;
      cashCharge: number;
      upiCharge: number;
    }>(
      [
        { $match: { shopId: objectShopId, createdAt: dateFilter } },
        {
          $group: {
            _id: null,
            totalTransactions: { $sum: 1 },
            cashToUpiCount: { $sum: { $cond: [{ $eq: ["$transactionType", "cash_to_upi"] }, 1, 0] } },
            paybingoCount: { $sum: { $cond: [{ $eq: ["$transactionType", "paybingo"] }, 1, 0] } },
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
      ],
      aggOptions
    ),
  ]);

  const entryRow = entryAgg[0] ?? {
    entryRow: 0,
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
    totalTransactions: 0,
    cashToUpiCount: 0,
    paybingoCount: 0,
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
        entryCount: entryRow.entryCount,
        totalTransactions: txnRow.totalTransactions,
        cashToUpiCount: txnRow.cashToUpiCount,
        paybingoCount: txnRow.paybingoCount,
        snapshotAt: new Date(),
        source,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, session }
  );

  return summary;
}

export interface EmailDispatchResult {
  sent: number;
  failed: { to: string; role: "owner" | "partner"; shopName: string; error: string }[];
}

export interface BatchSummaryResult {
  dateKey: string;
  skipped?: boolean;
  reason?: string;
  totalShops: number;
  succeeded: number;
  failed: { shopId: string; shopName: string; error: string }[];
  emails?: EmailDispatchResult;
}

async function sendAndRecord(
  summaryId: mongoose.Types.ObjectId,
  report: Omit<ISummaryReport, "emailStatus" | "emailError">,
  send: () => Promise<void>
): Promise<void> {
  let failure: unknown;
  try {
    await send();
  } catch (err) {
    failure = err;
  }

  const record: ISummaryReport = {
    ...report,
    emailStatus: failure ? "failed" : "sent",
    ...(failure ? { emailError: failure instanceof Error ? failure.message : String(failure) } : {}),
  };

  try {
    // Replace the old record when the same date is run again
    await DailyShopSummary.updateOne({ _id: summaryId }, { $pull: { reports: { reportId: record.reportId } } });
    await DailyShopSummary.updateOne({ _id: summaryId }, { $push: { reports: record } });
  } catch (err) {
    console.error("Failed to save report record:", err);
  }

  if (failure) throw failure;
}

async function sendDailyEmailsForShop(params: {
  shopId: mongoose.Types.ObjectId;
  shopName: string;
  dateKey: string;
  summary: IDailyShopSummary;
  recipientEmail: string;
}): Promise<EmailDispatchResult> {
  const { shopId, shopName, dateKey, summary, recipientEmail } = params;
  const result: EmailDispatchResult = { sent: 0, failed: [] };

  // 1) Generate PDF & send email for each active OWNER in this shop
  try {
    const owners = await User.find({ shopId, role: "owner", isActive: true })
      .select("_id name email")
      .lean();

    for (const owner of owners) {
      try {
        const meta = buildReportMeta({ type: "DS", shopName, dateKey, ownerKey: `${shopId}:${owner._id}` });
        const ownerPdf = await generateOwnerDailySummaryPdfBuffer({
          shopName,
          ownerName: owner.name,
          dateKey,
          summary,
          meta,
        });

        await sendAndRecord(
          summary._id,
          {
            reportId: meta.reportId,
            type: "DS",
            userId: owner._id,
            userName: owner.name,
            shopName,
            generatedAt: meta.generatedAt,
            emailedTo: recipientEmail,
          },
          () =>
            sendOwnerDailySummaryEmail({
              to: recipientEmail,
              ownerName: owner.name,
              shopName,
              dateKey,
              summary,
              pdfBuffer: ownerPdf,
              meta,
            })
        );
        result.sent += 1;
      } catch (err) {
        result.failed.push({
          to: recipientEmail,
          role: "owner",
          shopName,
          error:
            err instanceof Error
              ? `${owner.name}: ${err.message}`
              : `${owner.name}: Failed to send owner email`,
        });
      }
    }
  } catch (err) {
    result.failed.push({
      to: recipientEmail,
      role: "owner",
      shopName,
      error: err instanceof Error ? err.message : "Failed to load owners",
    });
  }

  // 2) Generate PDF & send email for each active PARTNER in this shop
  try {
    const { start: periodStart, end: periodEnd } = getCustomRangeIST(dateKey, dateKey);
    const partners = await User.find({ shopId, role: "partner", isActive: true })
      .select("_id name email")
      .lean();

    for (const partner of partners) {
      try {
        const entries = await Entry.find({
          shopId,
          createdBy: partner._id,
          createdByRole: "partner",
          createdAt: { $gte: periodStart, $lt: periodEnd },
        })
          .select("formName serviceName serviceTypeSnapshot amount partnerShare ownerShare")
          .sort({ createdAt: 1 })
          .lean();

        const totalRevenue = entries.reduce((sum, e) => sum + e.amount, 0);
        const totalMyShare = entries.reduce((sum, e) => sum + e.partnerShare, 0);

        const sharedEntries = entries
          .filter((e) => e.serviceTypeSnapshot === "shared")
          .map((e) => ({
            formName: e.formName || e.serviceName,
            serviceName: e.serviceName,
            ownerShare: e.ownerShare,
            partnerShare: e.partnerShare,
            amount: e.amount,
          }));

        const meta = buildReportMeta({ type: "PE", shopName, dateKey, ownerKey: `${shopId}:${partner._id}` });
        const partnerPdf = await generatePartnerDailyEarningsPdfBuffer({
          shopName,
          partnerName: partner.name,
          dateKey,
          totalRevenue,
          totalMyShare,
          sharedEntries,
          meta,
        });

        await sendAndRecord(
          summary._id,
          {
            reportId: meta.reportId,
            type: "PE",
            userId: partner._id,
            userName: partner.name,
            shopName,
            generatedAt: meta.generatedAt,
            emailedTo: recipientEmail,
            totalRevenue,
            totalMyShare,
            sharedEntries,
          },
          () =>
            sendPartnerDailyEarningsEmail({
              to: recipientEmail,
              partnerName: partner.name,
              shopName,
              dateKey,
              totalRevenue,
              totalMyShare,
              sharedEntriesCount: sharedEntries.length,
              pdfBuffer: partnerPdf,
              meta,
            })
        );
        result.sent += 1;
      } catch (err) {
        result.failed.push({
          to: recipientEmail,
          role: "partner",
          shopName,
          error:
            err instanceof Error
              ? `${partner.name}: ${err.message}`
              : `${partner.name}: Failed to send partner email`,
        });
      }
    }
  } catch (err) {
    result.failed.push({
      to: recipientEmail,
      role: "partner",
      shopName,
      error: err instanceof Error ? err.message : "Failed to load partners",
    });
  }

  return result;
}

export async function generateDailySummariesForAllShops(
  dateKey: string = getTodayDateStrIST(),
  source: DailySummarySource = "cron"
): Promise<BatchSummaryResult> {
  assertValidDateKey(dateKey);

  if (source === "cron") {
    const staleCutoff = new Date(Date.now() - STALE_RUN_MS);
    try {
      const claimed = await CronJobRun.findOneAndUpdate(
        {
          jobName: JOB_NAME,
          dateKey,
          $or: [
            { status: "failed" },
            { status: "running", startedAt: { $lt: staleCutoff } },
          ],
        },
        {
          $set: { status: "running", startedAt: new Date(), error: undefined, finishedAt: undefined },
        },
        { new: true }
      );

      if (!claimed) {
        await CronJobRun.create({
          jobName: JOB_NAME,
          dateKey,
          status: "running",
          startedAt: new Date(),
        });
      }
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
        return {
          dateKey,
          skipped: true,
          reason: `Cron job already completed or is actively running for ${dateKey}.`,
          totalShops: 0,
          succeeded: 0,
          failed: [],
        };
      }
      throw err;
    }
  }

  // Step 1: Create & commit all snapshots first (isolated from email sending)
  const mongoSession = await mongoose.startSession();
  let totalShops = 0;
  const generatedSnapshots: {
    shopId: mongoose.Types.ObjectId;
    shopName: string;
    summary: IDailyShopSummary;
  }[] = [];

  try {
    await mongoSession.withTransaction(async () => {
      // The transaction can be retried, so start with an empty list each time
      generatedSnapshots.length = 0;

      const shops = await Shop.find({})
        .select("_id shopName")
        .session(mongoSession)
        .lean();

      totalShops = shops.length;

      for (const shop of shops) {
        const summary = await generateDailyShopSummary(shop._id, dateKey, source, mongoSession);
        generatedSnapshots.push({ shopId: shop._id, shopName: shop.shopName, summary });
      }

      if (source === "cron") {
        await CronJobRun.updateOne(
          { jobName: JOB_NAME, dateKey },
          { $set: { status: "completed", finishedAt: new Date() } },
          { session: mongoSession }
        );
      }
    });
  } catch (err) {
    if (source === "cron") {
      await CronJobRun.updateOne(
        { jobName: JOB_NAME, dateKey },
        {
          $set: {
            status: "failed",
            finishedAt: new Date(),
            error: err instanceof Error ? err.message : String(err),
          },
        }
      ).catch(() => { });
    }
    throw err;
  } finally {
    await mongoSession.endSession();
  }

  // Step 2: After snapshots are safely committed, send emails sequentially
  const recipientEmail = process.env.REPORT_EMAIL?.trim();
  const emailResult: EmailDispatchResult = { sent: 0, failed: [] };

  if (recipientEmail) {
    for (const item of generatedSnapshots) {
      try {
        const shopEmailResult = await sendDailyEmailsForShop({
          shopId: item.shopId,
          shopName: item.shopName,
          dateKey,
          summary: item.summary,
          recipientEmail,
        });
        emailResult.sent += shopEmailResult.sent;
        emailResult.failed.push(...shopEmailResult.failed);
      } catch (err) {
        emailResult.failed.push({
          to: recipientEmail,
          role: "owner",
          shopName: item.shopName,
          error: err instanceof Error ? err.message : "Email dispatch failed",
        });
      }
    }
  } else {
    emailResult.failed.push({
      to: "",
      role: "owner",
      shopName: "all",
      error: "Missing REPORT_EMAIL environment variable.",
    });
  }

  return {
    dateKey,
    totalShops,
    succeeded: totalShops,
    failed: [],
    emails: emailResult,
  };
}
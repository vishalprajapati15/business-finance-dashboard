import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import crypto from "node:crypto";
import dbConnect from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import User from "@/models/User";
import {
  createTransactionSchema,
  calculateTransactionChargePaise,
  generateTransactionId,
} from "@/lib/validations/transaction";
import { rupeesToPaise, escapeCsvCell } from "@/lib/utils";
import {
  getTodayRangeIST,
  getYesterdayRangeIST,
  getLast7DaysRangeIST,
  getThisMonthRangeIST,
  getCustomRangeIST,
  formatDateIST,
  formatTimeIST,
} from "@/lib/date-utils";
import {
  requireSession,
  handleApiError,
  ApiError,
  assertValidObjectId,
} from "@/lib/permissions";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === 11000
  );
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession();
    await dbConnect();

    const sp = req.nextUrl.searchParams;
    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const filter: Record<string, unknown> = { shopId };

    if (session.role === "owner") {
      const userId = sp.get("userId");
      const role = sp.get("role");
      if (userId) {
        assertValidObjectId(userId, "user ID");
        filter.userId = new mongoose.Types.ObjectId(userId);
      }
      if (role === "owner" || role === "partner" || role === "worker") {
        filter.createdByRole = role;
      }
    } else {
      // Strict isolation: partners and workers can only ever read their own transactions.
      filter.userId = new mongoose.Types.ObjectId(session.userId);
    }

    const transactionType = sp.get("transactionType");
    if (transactionType === "cash_to_upi" || transactionType === "paybingo") {
      filter.transactionType = transactionType;
    }

    const chargeMethod = sp.get("chargeMethod");
    if (chargeMethod === "cash" || chargeMethod === "upi") {
      filter.chargeMethod = chargeMethod;
    }

    const search = sp.get("search")?.trim();
    if (search) {
      const safe = escapeRegex(search);
      const orClauses: Record<string, unknown>[] = [
        { transactionId: { $regex: safe, $options: "i" } },
        { paybingoTransactionId: { $regex: safe, $options: "i" } },
        { createdByUsername: { $regex: safe, $options: "i" } },
      ];
      if (session.role === "owner") {
        orClauses.push({ createdByName: { $regex: safe, $options: "i" } });
      }
      filter.$or = orClauses;
    }

    const period = sp.get("period");
    const dateFrom = sp.get("dateFrom");
    const dateTo = sp.get("dateTo");

    if (dateFrom && dateTo) {
      try {
        const { start, end } = getCustomRangeIST(dateFrom, dateTo);
        filter.createdAt = { $gte: start, $lt: end };
      } catch (e) {
        throw new ApiError(
          e instanceof Error ? e.message : "Invalid date range.",
          422
        );
      }
    } else if (period === "today") {
      const { start, end } = getTodayRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    } else if (period === "yesterday") {
      const { start, end } = getYesterdayRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    } else if (period === "week") {
      const { start, end } = getLast7DaysRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    } else if (period === "month") {
      const { start, end } = getThisMonthRangeIST();
      filter.createdAt = { $gte: start, $lt: end };
    }

    const sort = sp.get("sort") === "oldest" ? 1 : -1;

    if (sp.get("format") === "csv") {
      if (session.role !== "owner") {
        throw new ApiError("Only the owner can export shop transactions.", 403);
      }
      const all = await Transaction.find(filter).sort({ createdAt: sort }).lean();
      const header = [
        "Transaction ID",
        "Transaction Type",
        "Created By",
        "Username",
        "Role",
        "Transaction Amount (INR)",
        "Service Charge (INR)",
        "Calculated Charge (INR)",
        "Charge Overridden",
        "Charge Payment Method",
        "PayBingo Transaction ID",
        "Date",
        "Time",
      ];
      const rows = all.map((t) => [
        t.transactionId,
        t.transactionType === "cash_to_upi" ? "Cash to UPI" : "PayBingo",
        t.createdByName,
        t.createdByUsername,
        t.createdByRole,
        (t.amount / 100).toFixed(2),
        (t.charge / 100).toFixed(2),
        (t.calculatedCharge / 100).toFixed(2),
        t.isChargeOverridden ? "Yes" : "No",
        t.chargeMethod.toUpperCase(),
        t.paybingoTransactionId ?? "",
        formatDateIST(t.createdAt),
        formatTimeIST(t.createdAt),
      ]);
      const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(",")).join("\n");
      
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="transactions-export.csv"',
        },
      });
    }

    const parsedPage = parseInt(sp.get("page") ?? "1", 10);
    const parsedLimit = parseInt(sp.get("limit") ?? "20", 10);
    const parsedOffset = parseInt(sp.get("offset") ?? "", 10);
    const page = Math.max(1, Number.isNaN(parsedPage) ? 1 : parsedPage);
    const limit = Math.min(100, Math.max(1, Number.isNaN(parsedLimit) ? 20 : parsedLimit));
    const skip = !Number.isNaN(parsedOffset) && parsedOffset >= 0
      ? parsedOffset
      : (page - 1) * limit;

    const [transactions, summaryAgg] = await Promise.all([
      Transaction.find(filter)
        .sort({ createdAt: sort })
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalTransactions: { $sum: 1 },
            cashToUpiCount: {
              $sum: { $cond: [{ $eq: ["$transactionType", "cash_to_upi"] }, 1, 0] },
            },
            paybingoCount: {
              $sum: { $cond: [{ $eq: ["$transactionType", "paybingo"] }, 1, 0] },
            },
            totalAmount: { $sum: "$amount" },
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

    const summary = summaryAgg[0] ?? {
      totalTransactions: 0,
      cashToUpiCount: 0,
      paybingoCount: 0,
      totalAmount: 0,
      cashToUpiAmount: 0,
      paybingoAmount: 0,
      totalCharge: 0,
      cashCharge: 0,
      upiCharge: 0,
    };

    const total = summary.totalTransactions;

    return NextResponse.json({
      transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      summary: {
        totalTransactions: summary.totalTransactions,
        cashToUpiCount: summary.cashToUpiCount,
        paybingoCount: summary.paybingoCount,
        totalAmount: summary.totalAmount,
        cashToUpiAmount: summary.cashToUpiAmount,
        paybingoAmount: summary.paybingoAmount,
        totalCharge: summary.totalCharge,
        cashCharge: summary.cashCharge,
        upiCharge: summary.upiCharge,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(["partner", "worker"]);
    await dbConnect();

    const body = await req.json();
    const parsed = createTransactionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid transaction input.",
        422
      );
    }

    const user = await User.findById(session.userId)
      .select("name username mobile role shopId isActive")
      .lean();

    if (!user || !user.isActive) {
      throw new ApiError("Your account is inactive or unavailable.", 403);
    }
    if (user.shopId.toString() !== session.shopId) {
      throw new ApiError("Invalid shop context.", 403);
    }

    const { transactionType, chargeMethod, paybingoTransactionId } = parsed.data;
    const amountPaise = rupeesToPaise(parsed.data.amount);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new ApiError("Transaction amount must be at least ₹0.01.", 422);
    }

    // Always recalculate the authoritative charge on the server.
    const serverCalculatedCharge = calculateTransactionChargePaise(
      transactionType,
      amountPaise
    );

    let appliedCharge = serverCalculatedCharge;
    let isChargeOverridden = false;

    if (
      parsed.data.isChargeOverridden === true &&
      parsed.data.charge !== undefined
    ) {
      const overridePaise = rupeesToPaise(parsed.data.charge);
      if (!Number.isInteger(overridePaise) || overridePaise < 0) {
        throw new ApiError("Service charge cannot be negative.", 422);
      }
      appliedCharge = overridePaise;
      isChargeOverridden = overridePaise !== serverCalculatedCharge;
    }

    const cleanPaybingoId =
      transactionType === "paybingo" ? paybingoTransactionId?.trim() : undefined;

    if (transactionType === "paybingo" && !cleanPaybingoId) {
      throw new ApiError("PayBingo Transaction ID is required.", 422);
    }

    // Safely handle possible timestamp collisions on unique transactionId.
    const maxAttempts = 5;
    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const suffix =
        attempt === 0 ? undefined : crypto.randomBytes(2).toString("hex").toUpperCase();
      const transactionId = generateTransactionId(Date.now(), suffix);

      try {
        const transaction = await Transaction.create({
          shopId: user.shopId,
          userId: user._id,
          createdByName: user.name,
          createdByUsername: user.username ?? user.mobile,
          createdByRole: user.role,
          transactionId,
          transactionType,
          amount: amountPaise,
          chargeMethod,
          charge: appliedCharge,
          calculatedCharge: serverCalculatedCharge,
          isChargeOverridden,
          paybingoTransactionId: cleanPaybingoId,
        });

        return NextResponse.json({ transaction }, { status: 201 });
      } catch (err: unknown) {
        if (isDuplicateKeyError(err)) {
          const keyPattern = (err as { keyPattern?: Record<string, unknown> }).keyPattern;
          if (keyPattern && "paybingoTransactionId" in keyPattern) {
            throw new ApiError("A PayBingo transaction with this reference ID already exists.", 409);
          }
          if (attempt < maxAttempts - 1) {
            lastError = err;
            continue;
          }
        }
        throw err;
      }
    }

    throw lastError ?? new ApiError("Could not generate a unique transaction ID.", 409);
  } catch (err) {
    return handleApiError(err);
  }
}

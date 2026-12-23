import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import Transaction from "@/models/Transaction";
import User from "@/models/User";
import { getTodayRangeIST } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

interface UserAggRow {
  _id: mongoose.Types.ObjectId;
  cash: number;
  upi: number;
  total: number;
}

export async function GET() {
  try {
    const session = await requireSession(["owner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const todayMatch = { shopId, createdAt: { $gte: todayStart, $lt: todayEnd } };

    // Reduced from 7 DB calls to 4 by combining totals and per-user breakdowns with $facet.
    const [entryFacetResult, expenseFacetResult, txnFacetResult, allUsers] =
      await Promise.all([
        Entry.aggregate([
          { $match: todayMatch },
          {
            $facet: {
              totals: [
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
              ],
              byUser: [
                {
                  $group: {
                    _id: "$createdBy",
                    cash: {
                      $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                    },
                    upi: {
                      $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
                    },
                    total: { $sum: "$amount" },
                  },
                },
              ],
            },
          },
        ]),
        Expense.aggregate([
          { $match: todayMatch },
          {
            $facet: {
              totals: [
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
              byUser: [
                {
                  $group: {
                    _id: "$userId",
                    cash: {
                      $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                    },
                    upi: {
                      $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
                    },
                    total: { $sum: "$amount" },
                  },
                },
              ],
            },
          },
        ]),
        // All transaction charges go 100% to owner's share (cash -> cash share, upi -> upi share)
        Transaction.aggregate([
          { $match: todayMatch },
          {
            $facet: {
              totals: [
                {
                  $group: {
                    _id: null,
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
              byUser: [
                {
                  $group: {
                    _id: "$userId",
                    cash: {
                      $sum: { $cond: [{ $eq: ["$chargeMethod", "cash"] }, "$charge", 0] },
                    },
                    upi: {
                      $sum: { $cond: [{ $eq: ["$chargeMethod", "upi"] }, "$charge", 0] },
                    },
                    total: { $sum: "$charge" },
                  },
                },
              ],
            },
          },
        ]),
        User.find({ shopId, role: { $in: ["partner", "worker"] } })
          .select("name username mobile role")
          .sort({ name: 1 })
          .lean(),
      ]);

    const todaySummary = entryFacetResult[0]?.totals?.[0] ?? {
      totalCollection: 0,
      cashCollection: 0,
      upiCollection: 0,
    };
    const entryByUserToday: UserAggRow[] = entryFacetResult[0]?.byUser ?? [];

    const todayExpenseSummary = expenseFacetResult[0]?.totals?.[0] ?? {
      totalExpenses: 0,
      cashExpenses: 0,
      upiExpenses: 0,
    };
    const expenseByUserToday: UserAggRow[] = expenseFacetResult[0]?.byUser ?? [];

    const todayTxnCharges = txnFacetResult[0]?.totals?.[0] ?? {
      totalCharge: 0,
      cashCharge: 0,
      upiCharge: 0,
    };
    const txnChargeByUserToday: UserAggRow[] = txnFacetResult[0]?.byUser ?? [];

    const combinedCashCollection = todaySummary.cashCollection + todayTxnCharges.cashCharge;
    const combinedUpiCollection = todaySummary.upiCollection + todayTxnCharges.upiCharge;
    const combinedTotalCollection = todaySummary.totalCollection + todayTxnCharges.totalCharge;

    const entryMap = new Map(entryByUserToday.map((r) => [r._id.toString(), r]));
    const expenseMap = new Map(expenseByUserToday.map((r) => [r._id.toString(), r]));
    const txnChargeMap = new Map(txnChargeByUserToday.map((r) => [r._id.toString(), r]));

    const buildUserRows = (role: "partner" | "worker") =>
      allUsers
        .filter((u) => u.role === role)
        .map((u) => {
          const id = u._id.toString();
          const rev = entryMap.get(id);
          const exp = expenseMap.get(id);
          const txn = txnChargeMap.get(id);
          const cashColl = (rev?.cash ?? 0) + (txn?.cash ?? 0);
          const upiColl = (rev?.upi ?? 0) + (txn?.upi ?? 0);
          return {
            _id: id,
            name: u.name,
            username: u.username ?? u.mobile,
            collectionCash: cashColl,
            collectionUpi: upiColl,
            collectionTotal: cashColl + upiColl,
            txnChargesCash: txn?.cash ?? 0,
            txnChargesUpi: txn?.upi ?? 0,
            txnChargesTotal: txn?.total ?? 0,
            expenseCash: exp?.cash ?? 0,
            expenseUpi: exp?.upi ?? 0,
            expenseTotal: exp?.total ?? 0,
          };
        });

    return NextResponse.json({
      today: {
        totalCollection: combinedTotalCollection,
        cashCollection: combinedCashCollection,
        upiCollection: combinedUpiCollection,
        txnChargesTotal: todayTxnCharges.totalCharge,
        txnChargesCash: todayTxnCharges.cashCharge,
        txnChargesUpi: todayTxnCharges.upiCharge,
      },
      expensesToday: {
        totalExpenses: todayExpenseSummary.totalExpenses,
        cashExpenses: todayExpenseSummary.cashExpenses,
        upiExpenses: todayExpenseSummary.upiExpenses,
      },
      balances: {
        netCash: combinedCashCollection - todayExpenseSummary.cashExpenses,
        netUpi: combinedUpiCollection - todayExpenseSummary.upiExpenses,
        netCollection: combinedTotalCollection - todayExpenseSummary.totalExpenses,
      },
      partnerBreakdown: buildUserRows("partner"),
      workerBreakdown: buildUserRows("worker"),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

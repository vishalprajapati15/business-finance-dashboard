import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import Transaction from "@/models/Transaction";
import { getTodayRangeIST, getThisMonthRangeIST } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

export async function GET() {
  try {
    const session = await requireSession(["worker"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);
    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();
    const todayDateMatch = { createdAt: { $gte: todayStart, $lt: todayEnd } };

    // Reduced from 6 DB calls to 3 using $facet over the month range.
    const [entryFacet, expenseFacet, txnFacet] = await Promise.all([
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $facet: {
            today: [
              { $match: todayDateMatch },
              {
                $group: {
                  _id: null,
                  totalEntries: { $sum: 1 },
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
            month: [
              {
                $group: {
                  _id: null,
                  totalEntries: { $sum: 1 },
                  totalCollection: { $sum: "$amount" },
                },
              },
            ],
          },
        },
      ]),
      Expense.aggregate([
        { $match: { shopId, userId: createdBy, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $facet: {
            today: [
              { $match: todayDateMatch },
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
                  totalCount: { $sum: 1 },
                },
              },
            ],
            month: [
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
                  totalCount: { $sum: 1 },
                },
              },
            ],
            recent: [
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $project: {
                  _id: 1,
                  title: 1,
                  category: 1,
                  paymentMethod: 1,
                  amount: 1,
                  createdAt: 1,
                },
              },
            ],
          },
        },
      ]),
      // All transaction charges go 100% to owner's share (cash -> cash share, upi -> upi share)
      Transaction.aggregate([
        { $match: { shopId, userId: createdBy, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $facet: {
            today: [
              { $match: todayDateMatch },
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
            month: [
              {
                $group: {
                  _id: null,
                  totalCharge: { $sum: "$charge" },
                },
              },
            ],
          },
        },
      ]),
    ]);

    const today = entryFacet[0]?.today?.[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
      cashCollection: 0,
      upiCollection: 0,
    };
    const month = entryFacet[0]?.month?.[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
    };
    const expensesToday = expenseFacet[0]?.today?.[0] ?? {
      totalExpenses: 0,
      cashExpenses: 0,
      upiExpenses: 0,
      totalCount: 0,
    };
    const expensesMonth = expenseFacet[0]?.month?.[0] ?? {
      totalExpenses: 0,
      cashExpenses: 0,
      upiExpenses: 0,
      totalCount: 0,
    };
    const recentExpenses = expenseFacet[0]?.recent ?? [];
    const txnCharges = txnFacet[0]?.today?.[0] ?? {
      totalCharge: 0,
      cashCharge: 0,
      upiCharge: 0,
    };
    const monthTxnCharge = txnFacet[0]?.month?.[0]?.totalCharge ?? 0;

    const totalCash = today.cashCollection + txnCharges.cashCharge;
    const totalUpi = today.upiCollection + txnCharges.upiCharge;
    const totalCollection = today.totalCollection + txnCharges.totalCharge;
    const monthTotalCollection = month.totalCollection + monthTxnCharge;

    return NextResponse.json({
      workerName: session.name,
      today: {
        totalEntries: today.totalEntries,
        totalCollection,
        cashCollection: totalCash,
        upiCollection: totalUpi,
        ownerShareCash: totalCash,
        ownerShareUpi: totalUpi,
        ownerShare: totalCollection,
        txnChargesCash: txnCharges.cashCharge,
        txnChargesUpi: txnCharges.upiCharge,
        txnChargesTotal: txnCharges.totalCharge,
      },
      month: {
        totalEntries: month.totalEntries,
        totalCollection: monthTotalCollection,
        netMonthly: monthTotalCollection - expensesMonth.totalExpenses,
      },
      expensesToday: {
        totalExpenses: expensesToday.totalExpenses,
        cashExpenses: expensesToday.cashExpenses,
        upiExpenses: expensesToday.upiExpenses,
        totalCount: expensesToday.totalCount,
      },
      expensesMonth: {
        totalExpenses: expensesMonth.totalExpenses,
        cashExpenses: expensesMonth.cashExpenses,
        upiExpenses: expensesMonth.upiExpenses,
        totalCount: expensesMonth.totalCount,
      },
      recentExpenses,
      balances: {
        netCash: totalCash - expensesToday.cashExpenses,
        netUpi: totalUpi - expensesToday.upiExpenses,
        netCollection: totalCollection - expensesToday.totalExpenses,
        isCalculated: true,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
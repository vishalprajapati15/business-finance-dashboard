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
    const session = await requireSession(["partner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);
    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();
    const todayDateMatch = { createdAt: { $gte: todayStart, $lt: todayEnd } };

    // Reduced from 5 DB calls (+1 separate recentExpenses call on client) to 3 using $facet.
    const [entryFacet, expenseFacet, todayTxnAgg] = await Promise.all([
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
                  partnerShare: { $sum: "$partnerShare" },
                  ownerShare: { $sum: "$ownerShare" },
                  cashCollection: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] },
                  },
                  upiCollection: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] },
                  },
                  ownerShareCash: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$ownerShare", 0] },
                  },
                  ownerShareUpi: {
                    $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$ownerShare", 0] },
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
                  partnerEarnings: { $sum: "$partnerShare" },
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
        { $match: { shopId, userId: createdBy, createdAt: { $gte: todayStart, $lt: todayEnd } } },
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
      ]),
    ]);

    const today = entryFacet[0]?.today?.[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
      partnerShare: 0,
      ownerShare: 0,
      cashCollection: 0,
      upiCollection: 0,
      ownerShareCash: 0,
      ownerShareUpi: 0,
    };
    const month = entryFacet[0]?.month?.[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
      partnerEarnings: 0,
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
    const txnChargesToday = todayTxnAgg[0] ?? { totalCharge: 0, cashCharge: 0, upiCharge: 0 };

    const ownerShareWithTxnCharges = today.ownerShare + txnChargesToday.totalCharge;
    const ownerShareCashWithTxnCharges = today.ownerShareCash + txnChargesToday.cashCharge;
    const ownerShareUpiWithTxnCharges = today.ownerShareUpi + txnChargesToday.upiCharge;
    const totalCashCollection = today.cashCollection + txnChargesToday.cashCharge;
    const totalUpiCollection = today.upiCollection + txnChargesToday.upiCharge;
    const totalCollection = today.totalCollection + txnChargesToday.totalCharge;

    return NextResponse.json({
      today: {
        totalEntries: today.totalEntries,
        totalCollection,
        partnerShare: today.partnerShare,
        ownerShare: ownerShareWithTxnCharges,
        ownerShareCash: ownerShareCashWithTxnCharges,
        ownerShareUpi: ownerShareUpiWithTxnCharges,
        cashCollection: totalCashCollection,
        upiCollection: totalUpiCollection,
        txnChargesCash: txnChargesToday.cashCharge,
        txnChargesUpi: txnChargesToday.upiCharge,
        txnChargesTotal: txnChargesToday.totalCharge,
      },
      month: {
        totalEntries: month.totalEntries,
        totalCollection: month.totalCollection,
        partnerEarnings: month.partnerEarnings,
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
        netCash: totalCashCollection - expensesToday.cashExpenses,
        netUpi: totalUpiCollection - expensesToday.upiExpenses,
        netCollection: totalCollection - expensesToday.totalExpenses,
        adjustedOwnerShare: ownerShareWithTxnCharges - expensesToday.totalExpenses,
        adjustedOwnerShareCash: ownerShareCashWithTxnCharges - expensesToday.cashExpenses,
        adjustedOwnerShareUpi: ownerShareUpiWithTxnCharges - expensesToday.upiExpenses,
        isCalculated: true,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

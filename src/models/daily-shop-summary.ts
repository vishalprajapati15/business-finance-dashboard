import mongoose, { Schema, type Document, type Model } from "mongoose";

export type DailySummarySource = "cron" | "manual";

export interface IDailyShopSummary extends Document {
  _id: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  /** Calendar date in IST (Asia/Kolkata) formatted as "YYYY-MM-DD". */
  dateKey: string;
  /** UTC start/end timestamps corresponding to [00:00, 24:00) IST for dateKey. */
  periodStart: Date;
  periodEnd: Date;

  // Collection totals (integer paise; entry revenue + transaction charges)
  totalAmount: number; // totalCash + totalUpi
  totalCash: number;
  totalUpi: number;

  // Net totals after expenses (integer paise)
  netAmount: number; // netCash + netUpi
  netCash: number; // totalCash - cashExpense
  netUpi: number; // totalUpi - upiExpense

  // Expense totals (integer paise)
  totalExpense: number; // cashExpense + upiExpense
  cashExpense: number;
  upiExpense: number;

  // Transaction totals (integer paise)
  totalCashToUpiAmount: number;
  totalPaybingoAmount: number;
  totalTransactionCharge: number; // totalTransactionChargeCash + totalTransactionChargeUpi
  totalTransactionChargeCash: number;
  totalTransactionChargeUpi: number;

  snapshotAt: Date;
  source: DailySummarySource;
  createdAt: Date;
  updatedAt: Date;
}

const DailyShopSummarySchema = new Schema<IDailyShopSummary>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },

    // Collection totals (integer paise)
    totalAmount: { type: Number, required: true, default: 0, min: 0 },
    totalCash: { type: Number, required: true, default: 0, min: 0 },
    totalUpi: { type: Number, required: true, default: 0, min: 0 },

    // Net totals (integer paise; can be negative if expenses exceed collections)
    netAmount: { type: Number, required: true, default: 0 },
    netCash: { type: Number, required: true, default: 0 },
    netUpi: { type: Number, required: true, default: 0 },

    // Expense totals (integer paise)
    totalExpense: { type: Number, required: true, default: 0, min: 0 },
    cashExpense: { type: Number, required: true, default: 0, min: 0 },
    upiExpense: { type: Number, required: true, default: 0, min: 0 },

    // Transaction totals (integer paise)
    totalCashToUpiAmount: { type: Number, required: true, default: 0, min: 0 },
    totalPaybingoAmount: { type: Number, required: true, default: 0, min: 0 },
    totalTransactionCharge: { type: Number, required: true, default: 0, min: 0 },
    totalTransactionChargeCash: { type: Number, required: true, default: 0, min: 0 },
    totalTransactionChargeUpi: { type: Number, required: true, default: 0, min: 0 },

    snapshotAt: { type: Date, required: true, default: () => new Date() },
    source: { type: String, enum: ["cron", "manual"], required: true, default: "cron" },
  },
  { timestamps: true }
);

// Prevent duplicate daily snapshots per shop and speed up owner history queries
DailyShopSummarySchema.index({ shopId: 1, dateKey: 1 }, { unique: true });
DailyShopSummarySchema.index({ shopId: 1, dateKey: -1 });

export default (mongoose.models.DailyShopSummary as Model<IDailyShopSummary>) ||
  mongoose.model<IDailyShopSummary>("DailyShopSummary", DailyShopSummarySchema);

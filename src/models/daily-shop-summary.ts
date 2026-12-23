import mongoose, { Schema, type Document, type Model } from "mongoose";

export type DailySummarySource = "cron" | "manual";

export interface IDailyShopSummary extends Document {
  _id: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  dateKey: string;
  periodStart: Date;
  periodEnd: Date;

  totalAmount: number; 
  totalCash: number;
  totalUpi: number;

  netAmount: number; 
  netCash: number; 
  netUpi: number; 

  totalExpense: number;
  cashExpense: number;
  upiExpense: number;

  totalCashToUpiAmount: number;
  totalPaybingoAmount: number;
  totalTransactionCharge: number; 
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

    totalAmount: { type: Number, required: true, default: 0, min: 0 },
    totalCash: { type: Number, required: true, default: 0, min: 0 },
    totalUpi: { type: Number, required: true, default: 0, min: 0 },

    netAmount: { type: Number, required: true, default: 0 },
    netCash: { type: Number, required: true, default: 0 },
    netUpi: { type: Number, required: true, default: 0 },

    totalExpense: { type: Number, required: true, default: 0, min: 0 },
    cashExpense: { type: Number, required: true, default: 0, min: 0 },
    upiExpense: { type: Number, required: true, default: 0, min: 0 },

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

DailyShopSummarySchema.index({ shopId: 1, dateKey: 1 }, { unique: true });
DailyShopSummarySchema.index({ shopId: 1, dateKey: -1 });

export default (mongoose.models.DailyShopSummary as Model<IDailyShopSummary>) ||
  mongoose.model<IDailyShopSummary>("DailyShopSummary", DailyShopSummarySchema);

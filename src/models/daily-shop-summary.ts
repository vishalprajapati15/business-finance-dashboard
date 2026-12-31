import mongoose, { Schema, type Document, type Model } from "mongoose";

export type DailySummarySource = "cron" | "manual";

export interface ISummaryReport {
  reportId: string;
  type: "DS" | "PE";
  userId: mongoose.Types.ObjectId;
  userName: string;
  shopName: string;
  generatedAt: string;
  emailedTo: string;
  emailStatus: "sent" | "failed";
  emailError?: string;
  totalRevenue?: number;
  totalMyShare?: number;
  sharedEntries?: {
    formName: string;
    serviceName: string;
    ownerShare: number;
    partnerShare: number;
    amount: number;
  }[];
}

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
  entryCount: number;
  totalTransactions: number;
  cashToUpiCount: number;
  paybingoCount: number;

  snapshotAt: Date;
  source: DailySummarySource;
  reports: ISummaryReport[];
  createdAt: Date;
  updatedAt: Date;
}

const SharedEntrySchema = new Schema(
  {
    formName: String,
    serviceName: String,
    ownerShare: Number,
    partnerShare: Number,
    amount: Number,
  },
  { _id: false }
);

const ReportSchema = new Schema<ISummaryReport>(
  {
    reportId: { type: String, required: true },
    type: { type: String, enum: ["DS", "PE"], required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true },
    shopName: { type: String, required: true },
    generatedAt: { type: String, required: true },
    emailedTo: { type: String, required: true },
    emailStatus: { type: String, enum: ["sent", "failed"], required: true },
    emailError: String,
    totalRevenue: Number,
    totalMyShare: Number,
    sharedEntries: { type: [SharedEntrySchema], default: undefined },
  },
  { _id: false }
);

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
    reports: { type: [ReportSchema], default: [] },
  },
  { timestamps: true }
);

DailyShopSummarySchema.index({ shopId: 1, dateKey: 1 }, { unique: true });
DailyShopSummarySchema.index({ shopId: 1, dateKey: -1 });

export default (mongoose.models.DailyShopSummary as Model<IDailyShopSummary>) ||
  mongoose.model<IDailyShopSummary>("DailyShopSummary", DailyShopSummarySchema);
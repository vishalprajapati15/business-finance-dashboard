import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  TRANSACTION_TYPES,
  CHARGE_PAYMENT_METHODS,
  type TransactionType,
  type ChargePaymentMethod,
} from "@/lib/validations/transaction";
import type { UserRole } from "./User";

export { TRANSACTION_TYPES, CHARGE_PAYMENT_METHODS };
export type { TransactionType, ChargePaymentMethod };

export interface ITransaction extends Document {
  _id: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdByName: string;
  createdByUsername: string;
  createdByRole: UserRole;
  transactionId: string;
  transactionType: TransactionType;
  amount: number; // integer paise
  chargeMethod: ChargePaymentMethod;
  charge: number; // integer paise (actual applied charge)
  calculatedCharge: number; // integer paise (server-computed reference charge)
  isChargeOverridden: boolean;
  paybingoTransactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    createdByName: { type: String, required: true, trim: true },
    createdByUsername: { type: String, required: true, trim: true },
    createdByRole: { type: String, enum: ["owner", "partner", "worker"], required: true },
    transactionId: { type: String, required: true, unique: true, trim: true, index: true },
    transactionType: { type: String, enum: TRANSACTION_TYPES, required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    chargeMethod: { type: String, enum: CHARGE_PAYMENT_METHODS, required: true },
    charge: { type: Number, required: true, min: 0 },
    calculatedCharge: { type: Number, required: true, min: 0 },
    isChargeOverridden: { type: Boolean, default: false },
    paybingoTransactionId: { type: String, trim: true },
  },
  { timestamps: true }
);

TransactionSchema.index({ shopId: 1, createdAt: -1 });
TransactionSchema.index({ shopId: 1, userId: 1, createdAt: -1 });
TransactionSchema.index({ shopId: 1, transactionType: 1, createdAt: -1 });
TransactionSchema.index({ shopId: 1, chargeMethod: 1, createdAt: -1 });
TransactionSchema.index(
  { shopId: 1, paybingoTransactionId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      transactionType: "paybingo",
      paybingoTransactionId: { $type: "string", $gt: "" },
    },
  }
);
export default (mongoose.models.Transaction as Model<ITransaction>) ||
  mongoose.model<ITransaction>("Transaction", TransactionSchema);

import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpensePaymentMethod,
} from "@/lib/validations/expense";

export { EXPENSE_CATEGORIES };
export type { ExpenseCategory, ExpensePaymentMethod };

export interface IExpense extends Document {
  _id: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdByName: string;
  createdByUsername: string;
  createdByRole: "partner" | "worker";
  category: ExpenseCategory;
  title: string;
  description?: string;
  amount: number; // integer paise
  paymentMethod: ExpensePaymentMethod;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    createdByName: { type: String, required: true, trim: true },
    createdByUsername: { type: String, required: true, trim: true },
    createdByRole: { type: String, enum: ["partner", "worker"], required: true },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    amount: { type: Number, required: true, min: 1 },
    paymentMethod: { type: String, enum: ["cash", "upi"], required: true },
  },
  { timestamps: true }
);

ExpenseSchema.index({ shopId: 1, createdAt: -1 });
ExpenseSchema.index({ shopId: 1, userId: 1, createdAt: -1 });
ExpenseSchema.index({ shopId: 1, category: 1, createdAt: -1 });
ExpenseSchema.index({ shopId: 1, paymentMethod: 1, createdAt: -1 });
ExpenseSchema.index({ shopId: 1, createdByRole: 1, createdAt: -1 });

export default (mongoose.models.Expense as Model<IExpense>) ||
  mongoose.model<IExpense>("Expense", ExpenseSchema);

import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ServiceType } from "./Service";

export interface IEntry extends Document {
  _id: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdByRole: "partner" | "worker";
  serviceId: mongoose.Types.ObjectId;
  serviceName: string;
  serviceTypeSnapshot: ServiceType;
  partnerSharePercentageSnapshot: number;
  formName?: string;
  paymentMethod?: "cash" | "upi";
  amount: number; // integer paise
  partnerShare: number; // integer paise
  ownerShare: number; // integer paise
  createdAt: Date;
  updatedAt: Date;
}

const EntrySchema = new Schema<IEntry>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    createdByRole: { type: String, enum: ["partner", "worker"], required: true },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true, index: true },
    serviceName: { type: String, required: true },
    serviceTypeSnapshot: { type: String, enum: ["shared", "non-shared"], required: true },
    partnerSharePercentageSnapshot: { type: Number, required: true },
    formName: { type: String, trim: true },
    paymentMethod: { type: String, required: true, enum: ["cash", "upi"] },
    amount: { type: Number, required: true, min: 0 },
    partnerShare: { type: Number, required: true, min: 0 },
    ownerShare: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

EntrySchema.index({ shopId: 1, createdAt: -1 });
EntrySchema.index({ shopId: 1, createdBy: 1, createdAt: -1 });
EntrySchema.index({ shopId: 1, serviceId: 1 });

export default (mongoose.models.Entry as Model<IEntry>) ||
  mongoose.model<IEntry>("Entry", EntrySchema);

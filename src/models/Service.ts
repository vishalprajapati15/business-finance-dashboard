import mongoose, { Schema, type Document, type Model } from "mongoose";

export type ServiceType = "shared" | "non-shared";

export interface IService extends Document {
  _id: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  serviceName: string;
  serviceType: ServiceType;
  partnerSharePercentage: number;
  description?: string;
  allowedPaymentMethods: ("cash" | "upi")[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    serviceName: { type: String, required: true, trim: true },
    serviceType: { type: String, enum: ["shared", "non-shared"], required: true, default: "non-shared" },
    partnerSharePercentage: { type: Number, default: 50, min: 0, max: 100 },
    description: { type: String, trim: true },
    allowedPaymentMethods: { type: [String], enum: ["cash", "upi"], default: ["cash", "upi"] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ServiceSchema.index({ shopId: 1, isActive: 1 });

export default (mongoose.models.Service as Model<IService>) ||
  mongoose.model<IService>("Service", ServiceSchema);


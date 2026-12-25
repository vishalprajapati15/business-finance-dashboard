import mongoose, { Schema, type Document, type Model } from "mongoose";

export type UserRole = "owner" | "partner" | "worker";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  mobile: string;
  username?: string;
  password: string;
  address?: string;
  role: UserRole;
  shopId: mongoose.Types.ObjectId;
  isActive: boolean;
  resetOtp?: number;
  resetOtpExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    mobile: { type: String, required: true, trim: true, unique: true, index: true },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      required: true,
      unique: true,
    },
    password: { type: String, required: true, select: false },
    address: { type: String, trim: true },
    role: {
      type: String,
      enum: ["owner", "partner", "worker"],
      required: true,
    },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    isActive: { type: Boolean, default: true },
    resetOtp: { type: Number, default: 0, select: false },
    resetOtpExpiresAt: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

UserSchema.index({ shopId: 1, role: 1 });

export default (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);
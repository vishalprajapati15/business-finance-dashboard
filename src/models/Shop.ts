import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IShop extends Document {
  _id: mongoose.Types.ObjectId;
  shopName: string;
  ownerId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ShopSchema = new Schema<IShop>(
  {
    shopName: { type: String, required: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  },
  { timestamps: true }
);

export default (mongoose.models.Shop as Model<IShop>) ||
  mongoose.model<IShop>("Shop", ShopSchema);

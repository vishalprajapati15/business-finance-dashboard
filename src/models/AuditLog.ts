import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { UserRole } from "./User";

export interface IAuditLog extends Document {
    shopId: mongoose.Types.ObjectId;
    entityType: "entry" | "expense" | "transaction";
    entityId: mongoose.Types.ObjectId;
    action: "update" | "delete";
    actorId: mongoose.Types.ObjectId;
    actorName: string;
    actorRole: UserRole;
    before: Record<string, unknown>;
    after?: Record<string, unknown>;
    createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
    {
        shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
        entityType: { type: String, enum: ["entry", "expense", "transaction"], required: true, index: true },
        entityId: { type: Schema.Types.ObjectId, required: true, index: true },
        action: { type: String, enum: ["update", "delete"], required: true },
        actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        actorName: { type: String, required: true, trim: true },
        actorRole: { type: String, enum: ["owner", "partner", "worker"], required: true },
        before: { type: Schema.Types.Mixed, required: true },
        after: { type: Schema.Types.Mixed },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);

AuditLogSchema.index({ shopId: 1, entityType: 1, entityId: 1, createdAt: -1 });

export default (mongoose.models.AuditLog as Model<IAuditLog>) ||
    mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
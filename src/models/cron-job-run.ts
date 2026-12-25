import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ICronJobRun extends Document {
  jobName: string;
  dateKey: string;
  status: "running" | "completed" | "failed";
  startedAt: Date;
  finishedAt?: Date;
  error?: string;
}

const CronJobRunSchema = new Schema<ICronJobRun>(
  {
    jobName: { type: String, required: true, trim: true },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ["running", "completed", "failed"],
      required: true,
      default: "running",
    },
    startedAt: { type: Date, required: true, default: () => new Date() },
    finishedAt: { type: Date },
    error: { type: String },
  },
  { timestamps: true }
);

// Enforces once-per-day atomicity at the database level
CronJobRunSchema.index({ jobName: 1, dateKey: 1 }, { unique: true });

export default (mongoose.models.CronJobRun as Model<ICronJobRun>) ||
  mongoose.model<ICronJobRun>("CronJobRun", CronJobRunSchema);

import mongoose, { Schema, Document, Types } from "mongoose";

export interface IPayment extends Document {
  order: Types.ObjectId;
  user: Types.ObjectId;
  reference: string;
  amountInCents: number;
  currency: "ZAR";
  status:
    | "pending"
    | "success"
    | "failed"
    | "abandoned"
    | "refunded";
  channel?: string;
  paidAt?: Date;
  failureMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    amountInCents: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Payment amount must be a whole number of cents",
      },
    },
    currency: {
      type: String,
      enum: ["ZAR"],
      default: "ZAR",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "success",
        "failed",
        "abandoned",
        "refunded",
      ],
      default: "pending",
    },
    channel: {
      type: String,
    },
    paidAt: {
      type: Date,
    },
    failureMessage: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ order: 1, createdAt: -1 });
paymentSchema.index({ user: 1, createdAt: -1 });

const Payment = mongoose.model<IPayment>(
  "Payment",
  paymentSchema
);

export default Payment;

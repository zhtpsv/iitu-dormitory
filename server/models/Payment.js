
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    plan: {
      type: String,
      enum: ["month", "term"],
      required: true
    },

    title: {
      type: String,
      required: true
    },

    amount: {
      type: Number,
      required: true
    },

    currency: {
      type: String,
      default: "kzt"
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Cancelled", "Failed"],
      default: "Pending"
    },

    stripeSessionId: {
      type: String,
      unique: true,
      sparse: true
    },

    stripePaymentIntentId: {
      type: String,
      default: ""
    },

    paidAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("Payment", paymentSchema);

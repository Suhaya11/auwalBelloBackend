import mongoose from "mongoose";

const ordersSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
    },
    qtt: {
      type: Number,
      default: 1,
    },
    checkout: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true, autoIndex: true, cleanIndexes: true },
);
export const Order = mongoose.model("orders", ordersSchema);

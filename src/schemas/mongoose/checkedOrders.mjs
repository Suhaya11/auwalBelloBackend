import mongoose from "mongoose";
const ObjectId = mongoose.Schema.Types.ObjectId;
const checkOrdersSchema = new mongoose.Schema(
  {
    products: [
      {
        title: {
          type: mongoose.Schema.Types.String,
        },
        description: {
          type: String,
        },
        color: {
          type: String,
        },
        size: {
          type: String,
          enum: ["adult", "teneger", "boy", "infant"],
          default: "adult",
        },
        price: { type: Number },
        qtt: {
          type: Number,
          default: 1,
        },
        productId: {
          type: mongoose.Schema.Types.ObjectId,
        },
      },
    ],
    userId: {
      type: ObjectId,
    },
    status: {
      type: String,
      enum: ["pending", "cancelled", "declined", "paid", "completed"], // only admin can set delcined,paid,or completed
      default: "pending",
    },
    note: {
      type: String,
    },
  },
  { timestamps: true, autoIndex: true, cleanIndexes: true },
);
export const Checkouts = mongoose.model(
  "checked_out_orders",
  checkOrdersSchema,
);

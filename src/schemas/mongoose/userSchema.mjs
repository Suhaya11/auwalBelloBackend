import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
    },
    orders: [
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
          enum: ["adult", "tenager", "boy", "infant"],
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
    email: {
      type: mongoose.Schema.Types.String,
    },
  },
  { timestamps: true, autoIndex: true, cleanIndexes: true },
);
export const User = mongoose.model("users", userSchema);

import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    images: [{ type: mongoose.Schema.Types.String }],
    price: { type: Number, required: true },
    status: { type: String, enum: ["available", "sold"], default: "available" },
    sizes: [{ type: String }],
  },
  { autoIndex: true, cleanIndexes: true, timestamps: true },
);

export const Product = mongoose.model("products", productSchema);

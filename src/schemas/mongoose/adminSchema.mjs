import mongoose from "mongoose";
const adminSchema = new mongoose.Schema(
  {
    auth: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
    secret: {
      type: String,
      required: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true, autoIndex: true, cleanIndexes: true },
);
export const Admin = mongoose.model("admin", adminSchema);

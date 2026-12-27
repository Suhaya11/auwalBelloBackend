import mongoose from "mongoose";

const notifySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
    },
    by: {
      type: String,
      enum: ["user", "admin", "system", "3rdParty"],
      default: "admin",
    },
  },
  { timestamps: true, autoIndex: true, cleanIndexes: true },
);
const recentMessagesSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
    },

    sender: {
      type: String,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
  },
  { timestamps: true },
);
recentMessagesSchema.index({ createdAt: -1 });
export const RecentMessages = mongoose.model(
  "recentMessages",
  recentMessagesSchema,
);
export const Notifications = mongoose.model("notifications", notifySchema);

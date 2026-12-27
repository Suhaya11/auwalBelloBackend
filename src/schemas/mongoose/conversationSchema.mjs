import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    messages: [
      {
        senderId: {
          type: mongoose.Schema.Types.ObjectId,
          select: false,
        },
        by: {
          type: String,
          enum: ["user", "admin"],
          default: "user",
        },
        text: {
          type: String,
        },
        time: {
          type: Date,
          default: new Date(),
        },
        isDeleted: {
          type: Boolean,
          default: false,
        },
        userDeleted: {
          type: Boolean,
          default: false,
        },
        adminDeleted: {
          type: Boolean,
          default: false,
        },
      },
    ],
  },
  { timestamps: true, autoIndex: true, cleanIndexes: true },
);
export const Conversation = mongoose.model("conversations", conversationSchema);

import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    messages: [
      {
        message: {
          type: String,
          required: true,
        },
        sender: {
          type: String,
        },
        reciever: {
          type: String,
        },
        time: {
          type: mongoose.Schema.Types.Date,
          default: new Date(),
        },
      },
    ],
  },
  { timestamps: true, autoIndex: true, cleanIndexes: true },
);
export const Message = mongoose.model("messages", messageSchema);

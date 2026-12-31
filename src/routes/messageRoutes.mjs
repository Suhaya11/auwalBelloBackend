import express from "express";
import { isAdmin, isUserLoggedIn } from "../middlewares/checks.mjs";
import { User } from "../schemas/mongoose/userSchema.mjs";
import { Conversation } from "../schemas/mongoose/conversationSchema.mjs";
import mongoose from "mongoose";
import { Admin } from "../schemas/mongoose/adminSchema.mjs";
import { RecentMessages } from "../schemas/mongoose/notificationSchema.mjs";
import { checkSchema, validationResult } from "express-validator";
import { messageInput } from "../schemas/input/message.mjs";
const router = express.Router();

//user send message to admin
router.patch(
  "/",
  isUserLoggedIn,
  checkSchema(messageInput),
  async (req, res) => {
    const result = validationResult(req);
    if (!result.isEmpty()) return res.send({ err: result.array().at(0).msg });
    const {
      body: { text },
    } = req;
    const userId = req.session.passport.user.user._id;
    const newMessage = { text, by: "user", time: new Date(), senderId: userId };
    try {
      const user = await User.findById(userId)
        .select("conversation")

        .lean();
      const userConv = await Conversation.findByIdAndUpdate(
        user.conversation,
        {
          $push: { messages: newMessage },
        },
        { new: true },
      );
      const recentMessage = new RecentMessages({
        sender: req.session.passport.user.user.username,
        conversationId: user.conversation,
        message: text,
      });
      await recentMessage.save();
      return res.send(userConv);
    } catch (err) {
      return res.status(500).send({ err: err.message });
    }
  },
);
// message by admin
router.patch("/byAdmin/:id", isAdmin, async (req, res) => {
  const {
    body: { text },
    params: { id },
  } = req;
  if (!mongoose.isValidObjectId(id)) return res.sendStatus(400);
  const newMessage = {
    text,
    by: "admin",
    time: new Date(),
    senderId: req.session.passport.user.user._id,
  };
  try {
    const { conversation } = await User.findById(id)
      .select("conversation")
      .lean();
    await Conversation.findByIdAndUpdate(conversation, {
      $push: { messages: newMessage },
    });
    const userConv = await Conversation.findById(conversation);
    return res.send(userConv);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});
// unsend message by sender
router.delete("/unsend/:id", isUserLoggedIn, async (req, res) => {
  const {
    params: { id },
  } = req;
  const userId = req.session.passport.user.user._id;
  if (!mongoose.isValidObjectId(id)) return res.sendStatus(400);
  try {
    const user = await User.findById(userId);
    if (!user) return res.sendStatus(401);

    // return res.send(filterdConv);
    // console.log(userConv);
    try {
      const convNow = await Conversation.findOneAndUpdate(
        {
          _id: user.conversation,
          messages: {
            $elemMatch: {
              _id: id,
              senderId: userId,
              isDeleted: false,
            },
          },
        },
        {
          $set: {
            "messages.$.text": "this message was deleted",
            "messages.$.isDeleted": true,
            "messages.$.userDeleted": true,
            "messages.$.adminDeleted": true,
          },
        },
        { new: true },
      );
      if (!convNow) return res.sendStatus(404);
      return res.send(convNow);
    } catch (err) {
      return res.status(500).send({ err: err.message });
    }
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});
// deleted for me by either sender or reciver
router.delete("/deleteforme/:id", isUserLoggedIn, async (req, res) => {
  const id = req.params.id;
  try {
    const user =
      req.session.passport.user.type == "users"
        ? await User.findById(req.session.passport.user.user._id)
        : await Admin.findById(req.session.passport.user.user._id);
    if (!user) return res.sendStatus(300);
    const messages = await Conversation.findOneAndUpdate(
      {
        _id: user.conversation,
        messages: {
          $elemMatch: {
            _id: id,
            isDeleted: false,
          },
        },
      },
      {
        $set: {
          "messages.$.userDeleted":
            req.session.passport.user.type == "users" ? true : false,
          "messages.$.adminDeleted":
            req.session.passport.user.type == "users" ? false : true,
        },
      },
      { new: true },
    );
    if (!messages) return res.sendStatus(404);
    return res.send(messages);
  } catch (error) {}
});

// get current users messages
router.get("/", isUserLoggedIn, async (req, res) => {
  try {
    const user = await User.findById(req.session.passport.user.user._id).select(
      "conversation",
    );
    const messages = await Conversation.findById(user.conversation);
    //lets work on deletion varierss
    return res.send(
      messages.messages.map((message) => {
        if (message.userDeleted) {
          message.isDeleted = true;
          message.text = "This message was deleted";
          return message;
        }
        return message;
      }),
    );
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

// get some users messages by admin
router.get("/:userOrConv/:id", isAdmin, async (req, res) => {
  const {
    params: { id, userOrConv },
  } = req;
  if (!mongoose.isValidObjectId(id)) return res.sendStatus(400);
  try {
    const user =
      userOrConv == "user"
        ? await User.findById(id).select("conversation")
        : null;
    if (!user && userOrConv == "user") return res.sendStatus(404);
    const message = await Conversation.findById(user?.conversation || id);
    return res.send(
      (message?.messages || []).map((item) =>
        item.isDeleted || item.adminDeleted
          ? { ...item.toObject(), text: "This message was deleted", isDeleted: true }
          : item,
      ),
    );
  } catch (error) {
    return res.status(500).send({ err: error.message });
  }
});
// get recent messages for admin
router.get("/recent", isAdmin, async (req, res) => {
  try {
    const message = await RecentMessages.find({}).limit(50);
    return res.send(message);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

// Return each customer's conversation with the identifier needed to reply.
router.get("/conversations", isAdmin, async (req, res) => {
  try {
    const users = await User.find({ conversation: { $exists: true } })
      .select("username conversation")
      .lean();
    const conversations = await Promise.all(
      users.map(async (user) => {
        const conversation = await Conversation.findById(user.conversation)
          .select("messages updatedAt")
          .lean();
        const messages = conversation?.messages || [];
        const lastMessage = messages.at(-1);
        return {
          userId: user._id,
          username: user.username,
          conversationId: user.conversation,
          updatedAt: conversation?.updatedAt,
          lastMessage: lastMessage?.text || "",
          lastMessageBy: lastMessage?.by || "",
          lastMessageAt: lastMessage?.time,
        };
      }),
    );

    return res.send(
      conversations.sort(
        (left, right) =>
          new Date(right.lastMessageAt || right.updatedAt || 0) -
          new Date(left.lastMessageAt || left.updatedAt || 0),
      ),
    );
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});
export default router;

/// next make messages fetching features
/// then check the endpoints
/// if anything works fine then switch to front end part of the project which migth be done by ai

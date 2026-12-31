import { Router } from "express";
import mongoose from "mongoose";
import { Checkouts } from "../schemas/mongoose/checkedOrders.mjs";
import { isAdmin, isUserLoggedIn } from "../middlewares/checks.mjs";
import { Notifications } from "../schemas/mongoose/notificationSchema.mjs";
const router = Router();

router.get("/", isAdmin, async (req, res) => {
  try {
    const orders = await Checkouts.find({}).sort({ createdAt: -1 }).limit(200);
    return res.send(orders);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

router.get("/mine", isUserLoggedIn, async (req, res) => {
  const userId = req.session.passport.user.user._id;
  try {
    const orders = await Checkouts.find({ userId }).sort({ createdAt: -1 });
    return res.send(orders);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

router.patch("/cancel/:id", isUserLoggedIn, async (req, res) => {
  const userId = req.session.passport.user.user._id;
  const {
    params: { id },
    body: { note },
  } = req;
  if (!mongoose.isValidObjectId(id)) return res.sendStatus(400);
  try {
    const order = await Checkouts.findOneAndUpdate(
      {
        userId,
        _id: id,
        status: "pending",
      },
      {
        $set: {
          status: "cancelled",
          note,
        },
      },
      { new: true },
    );
    if (!order) return res.sendStatus(404);
    const adminNotification = new Notifications({
      title: `Order cancelled by ${req.session.passport.user.user.username}`,
      content: `The above named user palaced order of some items but he now cancelled his order now. ${note ? `<br/> His  reason is <b> ${note} </b> ` : ""}`,
      userId,
      orderId: order?._id,
      by: "user",
    });
    const userNotification = new Notifications({
      title: "You cancelled order",
      content: `You cancelled the ourder you placed. <br/> You can view the order and and see what can be done or contact admin for futher follow ups ${note ? `<br/> Your reason is <b> ${note} </b> ` : ""}`,
      receiver: userId,
      orderId: order._id,
      by: "admin",
    });
    await adminNotification.save();
    await userNotification.save();
    return res.send(order);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

// resolve checkout by admin
router.patch("/:action/:id", isAdmin, async (req, res) => {
  const {
    params: { action, id },
    body: { note },
  } = req;
  if (
    (action !== "declined" && action !== "paid" && action !== "completed") ||
    !mongoose.isValidObjectId(id)
  )
    return res.sendStatus(400);

  try {
    const modify = await Checkouts.findByIdAndUpdate(
      id,
      {
        $set: {
          status: action,
          note,
        },
      },
      { new: true },
    );
    if (!modify) return res.sendStatus(404);
    const adminNotification = new Notifications({
      title: `Order ${modify._id} marked ${action}`,
      content: note || `Order status changed to ${action}.`,
      userId: modify.userId,
      orderId: modify._id,
      by: "user",
    });
    const userNotification = new Notifications({
      title: "Your order has been " + action,
      content: note
        ? `Admin marked your order ${action}: ${note}`
        : `Admin marked your order ${action}.`,
      receiver: modify.userId,
      orderId: modify._id,
      by: "admin",
    });
    await adminNotification.save();
    await userNotification.save();
    return res.send(modify);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

export default router;

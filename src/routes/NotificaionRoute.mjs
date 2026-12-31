import { Router } from "express";
import { isUserLoggedIn } from "../middlewares/checks.mjs";
import { Notifications } from "../schemas/mongoose/notificationSchema.mjs";

const router = Router();
/// get users notification
router.get("/user", isUserLoggedIn, async (req, res) => {
  const userId = req.session.passport.user.user._id;
  try {
    const notifys = await Notifications.find({ receiver: userId })
      .sort({ createdAt: -1 })
      .limit(100);
    return res.send(notifys);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

export default router;

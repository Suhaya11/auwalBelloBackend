import express from "express";
import "../strategies/admin-local.mjs";
import "../strategies/LocatStratagy.mjs";
import { checkSchema } from "express-validator";
import { adminInputSchema } from "../schemas/input/admin.mjs";
import passport from "passport";
import { isAdmin } from "../middlewares/checks.mjs";
import { Notifications } from "../schemas/mongoose/notificationSchema.mjs";
const router = express.Router();

router.post(
  "/login",
  checkSchema(adminInputSchema),
  passport.authenticate("admin-local"),
  async (req, res) => {
    return res.sendStatus(200);
  },
);

router.get("/notification", isAdmin, async (req, res) => {
  try {
    const notify = await Notifications.find({ by: "user" })
      .sort({ createdAt: -1 })
      .limit(100);
    return res.send(notify);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

export default router;

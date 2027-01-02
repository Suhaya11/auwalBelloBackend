import express from "express";
import "../strategies/admin-local.mjs";
import "../strategies/LocatStratagy.mjs";
import { checkSchema, validationResult } from "express-validator";
import { adminInputSchema } from "../schemas/input/admin.mjs";
import passport from "passport";
import { isAdmin } from "../middlewares/checks.mjs";
import { Notifications } from "../schemas/mongoose/notificationSchema.mjs";
const router = express.Router();

router.post(
  "/login",
  checkSchema(adminInputSchema),
  (req, res, next) => {
    const result = validationResult(req);
    if (!result.isEmpty()) {
      return res.status(400).send({ err: result.array().at(0).msg });
    }

    passport.authenticate("admin-local", (err, admin, info) => {
      if (err) return next(err);
      if (!admin) {
        return res
          .status(401)
          .send({ err: info?.message || "Invalid admin credentials." });
      }

      req.logIn(admin, (loginErr) => {
        if (loginErr) return next(loginErr);
        return res.sendStatus(200);
      });
    })(req, res, next);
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

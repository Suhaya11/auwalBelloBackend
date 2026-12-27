import express from "express";
import "../strategies/admin-local.mjs";
import "../strategies/LocatStratagy.mjs";
import { checkSchema } from "express-validator";
import { adminInputSchema } from "../schemas/input/admin.mjs";
import passport from "passport";
const router = express.Router();

router.post(
  "/login",
  checkSchema(adminInputSchema),
  passport.authenticate("admin-local"),
  async (req, res) => {
    return res.sendStatus(200);
  },
);

export default router;

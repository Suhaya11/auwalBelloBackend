import { Router, text } from "express";
import { checkSchema, validationResult } from "express-validator";
import { userInputSchema } from "../schemas/input/userInputSchema.mjs";
import "../strategies/LocatStratagy.mjs";
import passport from "passport";
import { User } from "../schemas/mongoose/userSchema.mjs";
import bcrypt from "bcrypt";
import { Conversation } from "../schemas/mongoose/conversationSchema.mjs";
const router = Router();

router.post(
  "/signup",
  checkSchema(userInputSchema),

  async (req, res) => {
    const {
      body: { username, password, email },
    } = req;

    const result = validationResult(req);
    if (!result.isEmpty()) return res.send({ err: result.array().at(0).msg });
    const welcome = new Conversation({
      messages: [
        {
          by: "admin",
          text: `Aslm ${username} Your higly welcome to this site please feel free to explore our high quality designs if you have any design in your mind you send it to us via whatsApp number on contact page`,
        },
      ],
    });
    const newUser = new User({
      username,
      password: await bcrypt.hash(password, 12),
      email,
      orders: [],
      conversation: welcome._id,
    });
    try {
      await newUser.save();
      await welcome.save();
      return res.send(newUser);
    } catch (err) {
      return res.status(500).send({ err: err.message });
    }
  },
);

router.post("/login", passport.authenticate("local"), async (req, res) => {
  console.log(req.user);
  return res.send(req?.session.passport.user || { err: "user not logged in" });
});

router.post("/logout", async (req, res) => {
  req.logOut((err) =>
    err ? res.status(400).send({ err: err }) : res.sendStatus(200),
  );
  return;
});

export default router;

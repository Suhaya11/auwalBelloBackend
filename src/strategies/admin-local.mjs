import passport from "passport";
import { Strategy } from "passport-local";

import { Admin } from "../schemas/mongoose/adminSchema.mjs";
import bcrypt from "bcrypt";
export default passport.use(
  "admin-local",
  new Strategy(
    { passReqToCallback: true },
    async (req, username, password, done) => {
      try {
        const { secret, auth } = req.body;
        const findedUser = await Admin.findOne({
          username,
        });
        console.log(findedUser, "here is finded user");
        if (
          !findedUser ||
          !(await bcrypt.compare(password, findedUser.password)) ||
          !(await bcrypt.compare(secret, findedUser.secret)) ||
          !(await bcrypt.compare(auth, findedUser.auth))
        )
          throw new Error("invalid credentials");
        done(null, findedUser);
      } catch (err) {
        done(err, null);
      }
    },
  ),
);

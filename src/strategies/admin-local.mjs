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
        const admin = await Admin.findOne({
          username,
        });
        if (!admin) {
          return done(null, false, { message: "Invalid admin credentials." });
        }

        const passwordMatches = await bcrypt.compare(password, admin.password);
        const secretMatches = await bcrypt.compare(secret, admin.secret);
        const authMatches = await bcrypt.compare(auth, admin.auth);
        if (!passwordMatches || !secretMatches || !authMatches) {
          return done(null, false, { message: "Invalid admin credentials." });
        }

        return done(null, admin);
      } catch (err) {
        return done(err);
      }
    },
  ),
);

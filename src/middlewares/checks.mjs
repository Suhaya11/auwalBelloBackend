import mongoose from "mongoose";

export const isAdmin = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req?.session?.passport?.user?.user?._id))
    return res.status(401).send({ err: "user not logged in" });
  if (req.session.passport.user.type !== "admin") return res.sendStatus(401);
  next();
};

export const isUserLoggedIn = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req?.session?.passport?.user?.user?._id))
    return res.status(401).send({ err: "user not logged in" });

  next();
};

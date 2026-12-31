import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import messageRoute from "./src/routes/messageRoutes.mjs";
import session from "express-session";
import cookieParser from "cookie-parser";
import MongoStore from "connect-mongo";
import passport from "passport";

import AdminRoute from "./src/routes/Admin.mjs";
import { addAdmin } from "./src/middlewares/addAdmin.mjs";
import ProductsRoute from "./src/routes/productsRoute.mjs";
import UsersRoute from "./src/routes/UsersRoute.mjs";
import CheckoutsRoute from "./src/routes/CheckoutsRoute.mjs";
import NotificationsRoute from "./src/routes/NotificaionRoute.mjs";
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: process.env.FRONT_END_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(cookieParser(process.env.COOKIEPARSER_SECRET));
// app.use(
//   session({
//     secret: "this is the secret",
//     cookie: { maxAge: 600000 },
//     saveUninitialized: true,
//     resave: false,
//     store: MongoStore.create({
//       client: mongoose.connection.getClient(),
//     }),
//   }),
// );

// connect to db

mongoose
  .connect(process.env.MONGO_URI)

  .then(() => {
    app.listen(PORT, () => {
      console.log("Listening on port ", PORT);
    });
  })
  .then(addAdmin)

  .catch((err) => {
    console.log(err);
  });

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24,
      secure: false,
      sameSite: "lax",
      httpOnly: true,
    },
    resave: false,

    saveUninitialized: false,
    store: MongoStore.create({
      client: mongoose.connection.getClient(),
    }),
  }),
);
app.use(passport.initialize());
app.use(passport.session());
app.use("/api/users", UsersRoute);
app.use("/api/wannan_path_din_admin_ne", AdminRoute);
app.use("/api/products", ProductsRoute);
app.use("/api/messages", messageRoute);
app.use("/api/checkouts", CheckoutsRoute);
app.use("/api/notifications", NotificationsRoute);
app.get("/", (req, res) => {
  if (!req.session.cookie.path) {
    req.session.visited = true;
  }
  return res.sendStatus(200);
});

app.get("/i", async (req, res) => {
  if (
    !req.session?.passport?.user?.user._id ||
    !req.isAuthenticated() ||
    !mongoose.isValidObjectId(req.session?.passport?.user?.user?._id)
  ) {
    return res.status(200).json({ loggedIn: false });
  }

  return res.status(200).json({
    loggedIn: true,
    userType: req.session.passport.user.type,
    user: req.session.passport.user.user.username,
  });
});

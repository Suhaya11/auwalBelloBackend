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
const frontendOrigin = (
  process.env.FRONT_END_URL || "http://localhost:5173"
).replace(/\/+$/, "");

const app = express();
app.use(express.json());
app.set("trust proxy", 1);
app.use(
  cors({
    origin: frontendOrigin,
    credentials: true,
  }),
);
//this is comment
app.use(cookieParser(process.env.COOKIEPARSER_SECRET));

async function startServer() {
  const requiredEnv = [
    "MONGO_URI",
    "SESSION_SECRET",
    "COOKIEPARSER_SECRET",
    "FRONT_END_URL",
    "ADMIN_USERNAME",
    "ADMIN_AUTH",
    "ADMIN_PASSWORD",
    "ADMIN_SECRET",
  ];
  const missingEnv = requiredEnv.filter((key) => !process.env[key]);
  if (missingEnv.length) {
    throw new Error(
      `Missing required environment variables: ${missingEnv.join(", ")}`,
    );
  }

  await mongoose.connect(process.env.MONGO_URI);
  await addAdmin();

  const isProduction = process.env.NODE_ENV === "production";
  app.use(
    session({
      secret: process.env.SESSION_SECRET,
      cookie: {
        maxAge: 1000 * 60 * 60 * 24,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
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

  app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Backend startup failed:", err);
  process.exit(1);
});

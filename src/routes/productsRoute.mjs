import { Router } from "express";
import { isAdmin, isUserLoggedIn } from "../middlewares/checks.mjs";
import { checkSchema, validationResult } from "express-validator";
import { productInputSchema } from "../schemas/input/productInputSchema.mjs";
import { Product } from "../schemas/mongoose/productSchema.mjs";
import mongoose from "mongoose";
import { User } from "../schemas/mongoose/userSchema.mjs";
import { Checkouts } from "../schemas/mongoose/checkedOrders.mjs";
import { Notifications } from "../schemas/mongoose/notificationSchema.mjs";
const router = Router();
router.post("/", checkSchema(productInputSchema), isAdmin, async (req, res) => {
  const result = validationResult(req);
  if (!result.isEmpty()) return res.send({ err: result.array().at(0).msg });
  const {
    body: { title, description, price, images, sizes },
  } = req;
  const newProduct = new Product({ title, description, price, images, sizes });
  try {
    await newProduct.save();
    return res.send(newProduct);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

// edit product  //admin
router.patch(
  "/:id",
  checkSchema(productInputSchema),
  isAdmin,
  async (req, res) => {
    const result = validationResult(req);
    if (!result.isEmpty()) return res.send({ err: result.array().at(0).msg });
    const {
      body: { title, description, price, images, sizes },
      params: { id },
    } = req;
    if (!mongoose.isValidObjectId(id))
      return res.send({ err: " invalid object id" });
    try {
      const theProduct = await Product.findById(id);
      if (!theProduct) return res.sendStatus(404);
      await Product.findByIdAndUpdate(id, {
        $set: {
          title: title ? title : theProduct.title,
          description: description ? description : theProduct.description,
          price: price ? price : theProduct.price,
          images: images?.length ? images : theProduct.images,
          sizes: sizes ? sizes : theProduct?.sizes,
        },
      });
      const updatad = await Product.findById(id);
      return res.send(updatad);
    } catch (err) {
      return res.status(500).send({ err: err.message });
    }
  },
);

// delete product // admin
router.delete(
  "/:id",

  isAdmin,
  async (req, res) => {
    const {
      params: { id },
    } = req;
    if (!mongoose.isValidObjectId(id))
      return res.send({ err: " invalid object id" });
    try {
      const updatad = await Product.findByIdAndDelete(id);
      if (!updatad) return res.sendStatus(404);
      return res.send(updatad);
    } catch (err) {
      return res.status(500).send({ err: err.message });
    }
  },
);
//get all products
router.get("/", async (req, res) => {
  try {
    const products = await Product.find({});
    return res.send(products);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

router.patch("/addToCart/:id", isUserLoggedIn, async (req, res) => {
  const {
    params: { id },
    body: { qtt, size, color },
  } = req;
  const userId = req.session.passport.user.user._id;
  if (!mongoose.isValidObjectId(id)) return res.send({ err: "invalid id" });
  const qtty = Number(qtt);
  if (isNaN(qtty)) return res.sendStatus(400);
  try {
    const product = await Product.findById(id);
    if (!product) return res.sendStatus(404);
    const { title, description, price, _id: productId } = product;

    const newItem = { title, description, price, productId, qtt, size, color };

    const alradyexits =
      (await User.findOneAndUpdate(
        {
          _id: userId,
          orders: {
            $elemMatch: {
              productId,
              color,
              size,
            },
          },
        },

        {
          $set: {
            "orders.$.qtt": newItem.qtt,
            "orders.$.size": newItem.size,
            "orders.$.color": newItem.color,
          },
        },
        { returnDocument: "after" },
      )
        .select("orders")
        .lean()) ||
      (await User.findByIdAndUpdate(
        userId,
        {
          $push: {
            orders: newItem,
          },
        },
        { returnDocument: "after" },
      )
        .select("orders")
        .lean());

    return res.send(alradyexits);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

// get my orderd items

router.get("/myOrders", isUserLoggedIn, async (req, res) => {
  const userId = req.session.passport.user.user._id;
  try {
    const myOrder = await User.findById(userId).select("orders").lean();
    return res.send(myOrder);

    // const myOrders = await User.findById(userId)
    //   .select("orders")
    //   .populate("orders.orderId")
    //   .lean();
    // if (myOrders.orders.length)
    //   return res.send(
    //     myOrders.orders
    //       .filter((item) => item.orderId && item.qtt > 0)
    //       .map(({ orderId, qtt }) => {
    //         return { product: orderId, qtt };
    //       }),
    //   );
    // return res.send([]);
    // const allOrders = await Promise.all(
    //   myOrders.orders?.map(async (order) => {
    //     return {
    //       qtt: order.qtt,
    //       product: await Product.findById(order?.orderId),
    //     };
    //   }),
    // );
    // return res.send(allOrders);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

//delete item from cart
router.delete("/myOrders/:id", isUserLoggedIn, async (req, res) => {
  const userId = req.user._id;
  console.log(userId, "user Id");
  const {
    params: { id },
  } = req;
  if (!mongoose.isValidObjectId(id)) return res.sendStatus(400);
  try {
    const itemexist = await User.findOne({
      _id: userId,
      "orders.productId": id,
    })
      .select("orders")
      .lean();

    if (!itemexist) return res.sendStatus(404);

    const updatedCart = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          orders: itemexist.orders.filter((item) => item.productId != id),
        },
      },
      { returnDocument: "after" },
    );
    return res.send(updatedCart);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});
// get order of a perticular person
router.get("/order/:id", isAdmin, async (req, res) => {
  const userId = req.params.id;
  if (!mongoose.isValidObjectId(userId))
    return res.send({ err: "invalid object " });
  try {
    const myOrders = await User.findById(userId).select("orders").lean();

    return res.send(myOrders);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

router.patch("/order/checkout", isUserLoggedIn, async (req, res) => {
  const userId = req.session.passport.user.user._id;
  try {
    const theCart = await User.findById(userId).select("orders").lean();
    const newCheckout = new Checkouts({
      products: [...theCart.orders],
      status: "pending",
      userId,
    });
    const adminNotification = new Notifications({
      title: `Order placed by ${req.session.passport.user.user.username}`,
      content: `The above named user palaced order of some items you can check out and what can be done`,
      userId,
      orderId: newCheckout._id,
      by: "user",
    });
    const userNotification = new Notifications({
      title: "You placed order",
      content: `You palaced order of some items you can check out and what can be done or contact the admin for further follow-ups`,
      reciever: userId,
      orderId: newCheckout._id,
      by: "admin",
    });
    const checkoutNow = await newCheckout.save();
    await adminNotification.save();
    await userNotification.save();
    await User.findByIdAndUpdate(userId, {
      $set: { orders: [] },
    });
    return res.send(checkoutNow);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

//cancell order by user

export default router;

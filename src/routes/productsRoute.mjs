import { Router } from "express";
import { isAdmin, isUserLoggedIn } from "../middlewares/checks.mjs";
import { checkSchema, validationResult } from "express-validator";
import { productInputSchema } from "../schemas/input/productInputSchema.mjs";
import { Product } from "../schemas/mongoose/productSchema.mjs";
import mongoose from "mongoose";
import { User } from "../schemas/mongoose/userSchema.mjs";
import { Checkouts } from "../schemas/mongoose/checkedOrders.mjs";
import { Notifications } from "../schemas/mongoose/notificationSchema.mjs";
import multer from "multer";
const router = Router();
const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;
const MAX_TOTAL_IMAGE_SIZE = 7 * 1024 * 1024;
const MAX_PRODUCT_IMAGES = 10;
const productImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_FILE_SIZE,
    files: MAX_PRODUCT_IMAGES,
  },
});

function parseProductImages(req, res, next) {
  productImageUpload.array("images", MAX_PRODUCT_IMAGES)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Each image must be 5 MB or smaller."
          : err.message;
      return res.status(400).send({ err: message });
    }

    return next(err);
  });
}

function parseProductSizes(sizes) {
  if (sizes === undefined || sizes === "") return [];
  if (Array.isArray(sizes) && sizes.every((size) => typeof size === "string")) {
    return sizes;
  }

  if (typeof sizes === "string") {
    let parsedSizes;
    try {
      parsedSizes = JSON.parse(sizes);
    } catch {
      throw new Error("sizes must be a JSON array of strings.");
    }

    if (
      Array.isArray(parsedSizes) &&
      parsedSizes.every((size) => typeof size === "string")
    ) {
      return parsedSizes;
    }
  }

  throw new Error("sizes must be a JSON array of strings.");
}

function createProductImageBucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "productImages",
  });
}

function saveProductImage(bucket, file, uploadedFileIds) {
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(file.originalname, {
      metadata: { contentType: file.mimetype },
    });
    uploadedFileIds.push(uploadStream.id);

    uploadStream.once("error", reject);
    uploadStream.once("finish", () => {
      resolve(`gridfs:${uploadStream.id.toString()}`);
    });
    uploadStream.end(file.buffer);
  });
}

async function removeUploadedImages(bucket, fileIds) {
  const results = await Promise.allSettled(
    fileIds.map((id) => bucket.delete(id)),
  );
  return results.filter((result) => result.status === "rejected");
}

router.post(
  "/",
  isAdmin,
  parseProductImages,
  checkSchema(productInputSchema),
  async (req, res) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).send({ err: result.array().at(0).msg });

    const {
      body: { title, description, price, images, sizes },
    } = req;
    const uploadedFiles = req.files || [];
    const totalImageSize = uploadedFiles.reduce(
      (total, file) => total + file.size,
      0,
    );

    if (totalImageSize > MAX_TOTAL_IMAGE_SIZE) {
      return res
        .status(400)
        .send({ err: "The combined image size cannot exceed 7 MB." });
    }

    if (uploadedFiles.some((file) => !file.mimetype.startsWith("image/"))) {
      return res.status(400).send({ err: "Only image files can be uploaded." });
    }

    let productSizes;
    try {
      productSizes = parseProductSizes(sizes);
    } catch (err) {
      return res.status(400).send({ err: err.message });
    }

    const imageReferences = Array.isArray(images)
      ? images
      : typeof images === "string"
        ? [images]
        : [];
    if (!imageReferences.every((image) => typeof image === "string")) {
      return res
        .status(400)
        .send({ err: "images must contain string values." });
    }

    const bucket = createProductImageBucket();
    const uploadedFileIds = [];

    try {
      const storedImages = [];
      for (const file of uploadedFiles) {
        storedImages.push(
          await saveProductImage(bucket, file, uploadedFileIds),
        );
      }

      const newProduct = new Product({
        title,
        description,
        price: Number(price),
        images: [...imageReferences, ...storedImages],
        sizes: productSizes,
      });
      await newProduct.save();
      return res.status(201).send(newProduct);
    } catch (err) {
      const cleanupFailures = await removeUploadedImages(
        bucket,
        uploadedFileIds,
      );
      return res.status(500).send({
        err: err.message,
        ...(cleanupFailures.length > 0 && {
          imageCleanupError:
            "One or more uploaded image files could not be removed.",
        }),
      });
    }
  },
);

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

// Stream product image bytes stored in the productImages GridFS bucket.
router.get("/images/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.sendStatus(400);

  try {
    const bucket = createProductImageBucket();
    const fileId = new mongoose.Types.ObjectId(id);
    const [file] = await bucket.find({ _id: fileId }).limit(1).toArray();
    if (!file) return res.sendStatus(404);

    res.set(
      "Content-Type",
      file.metadata?.contentType || "application/octet-stream",
    );
    res.set("Content-Disposition", "inline");

    const downloadStream = bucket.openDownloadStream(fileId);
    downloadStream.on("error", (err) => {
      if (res.headersSent) {
        res.destroy(err);
        return;
      }
      res.status(500).send({ err: err.message });
    });
    downloadStream.pipe(res);
  } catch (err) {
    return res.status(500).send({ err: err.message });
  }
});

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

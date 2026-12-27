import { Admin } from "../schemas/mongoose/adminSchema.mjs";
export const addAdmin = async () => {
  const admin = await Admin.findOne({
    username: process.env.ADMIN_USERNAME,
  });
  if (admin) {
    // console.log(admin);
    return;
  }
  const auth = await bcrypt.hash(process.env.ADMIN_AUTH, 12);
  const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  const secret = await bcrypt.hash(process.env.ADMIN_SECRET, 12);
  const newAdmin = new Admin({
    username: process.env.ADMIN_USERNAME,
    auth,
    password,
    secret,
  });
  try {
    await newAdmin.save();
    console.log(newAdmin, "new admin created");
    return;
  } catch (err) {
    console.log(err.message);
    return;
  }
};

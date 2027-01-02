
featrues to be added
add min sign up on startup from env
admin login 
admin add products with the price per quantity, photos,name,descripting,
admin delete products
admin edit products

user signup
user login
user view projucts and choose product(s) he need and place order
user checkout his order 
on user checkout generate a predefined message to admin describing the order with all array containg _ids of the selected products and fetch them for him for him to view

on checkout start a conversation with admin sending names  of the products selected with admin the ability of both user and admin to tap on each product to open the product

user and admin my continue with their converstion with maximum message of hundered messaages fifty each
# auwalBelloBackend

## Product image uploads

`POST /api/products/` accepts multipart form data for admin product creation. Add each image as a file field named `images`; the backend stores the file bytes in MongoDB GridFS (`productImages.files` and `productImages.chunks`) and records a `gridfs:<id>` reference in the product's existing `images` string array. Existing image URL strings remain supported.

Retrieve an uploaded image from `GET /api/products/images/:id`, using the ID portion after `gridfs:`. Upload limits are 5 MB per image and 7 MB total.

Product prices are stored as numeric amounts denominated in Nigerian naira (NGN).

## Storefront APIs

Checkout routes are mounted under `/api/checkouts`: admins can list and resolve orders; signed-in users can list and cancel their own orders. Notification routes are mounted under `/api/notifications`. Admin customer conversations can be listed from `GET /api/messages/conversations`.

## Render deployment

Create a Render **Web Service** for `backend/`, with build command `npm ci` and start command `npm start`. Configure the environment variables listed in `.env.example` in the Render dashboard, using `NODE_ENV=production`. Render supplies `PORT`; do not set it manually. Use your MongoDB Atlas connection string for `MONGO_URI`, and the deployed frontend's full HTTPS origin (without a trailing slash) for `FRONT_END_URL`.

The service connects to MongoDB and provisions the admin account from `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_AUTH`, and `ADMIN_SECRET` before listening. Those values are only used to create the account if that username does not already exist. The session cookie is configured for cross-origin HTTPS requests in production.

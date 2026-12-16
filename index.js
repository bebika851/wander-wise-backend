import express from "express";
import connectDB from "./config/database.js";
import handlers from "./handlers/index.js";
import errorMiddleWare from "./middlewares/error.js";
import { authMiddleware } from "./middlewares/auth.js";
import cors from "cors";
import "dotenv/config";
import { testCloudinary } from "./config/cloudinary.js";

console.log("Cloudinary credentials:", {
  cloudName: !!process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: !!process.env.CLOUDINARY_API_KEY,
  apiSecret: !!process.env.CLOUDINARY_API_SECRET,
});

const app = express();

const PORT = process.env.PORT;

connectDB(); //calling fuction to establish database cnnection

testCloudinary();
//for testing purpose
/*app.get("/", (req, res) => {
  res.send("Hello, World!");
});*/

app.use(express.json()); // middleware to parse json request bodies
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(authMiddleware); //middleware to check login status of user
app.use("/", handlers);
app.use(errorMiddleWare); //middleware to handle errors

app.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});

import express from "express";
import cors from "cors";
import "dotenv/config";
import { clerkMiddleware, requireAuth } from '@clerk/express'
import aiRouter from "./routes/aiRoutes.js";
import connectCloudinary from "./config/cloudinary.js";
import userRouter from "./routes/userRoutes.js";


// Creating App using Express
const app = express();
await connectCloudinary()

// Middleware
app.use(cors());

// All request will be pass using the cors package
app.use(express.json());

// All request will be pass using this json()
app.use(clerkMiddleware())

// Route
app.get("/", (req, res) => res.send("Server is Live"));
app.use(requireAuth())

app.use('/api/ai', aiRouter)
app.use('/api/user', userRouter)

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(err.status || 400).json({
    success: false,
    message: err?.message || "Unexpected request error",
  });
});

const PORT = process.env.PORT || 3000;

// To start this App
app.listen(PORT, () => {
  console.log("Server is running on port", PORT);
});

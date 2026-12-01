import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { connectDB } from "./config/db.js";

import authRoutes from "./routes/auth.js";
import applicationsRoutes from "./routes/applications.js";
import roomsRoutes from "./routes/rooms.js";
import roommateRoutes from "./routes/roommates.js";
import complaintsRoutes from "./routes/complaints.js";
import studentsRoutes from "./routes/students.js";
import dashboardRoutes from "./routes/dashboard.js";
import notificationRoutes from "./routes/notifications.js";
import messageRoutes from "./routes/messages.js";
import teamRoutes from "./routes/team.js";
import paymentRoutes, { stripeWebhook } from "./routes/payments.js";
import Payment from "./models/Payment.js";

import Room from "./models/Room.js";
import User from "./models/User.js";

dotenv.config();

const app = express();

const PORT = Number(process.env.BACKEND_PORT || 5001);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("Invalid BACKEND_PORT in .env");
}

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173"
    ]
  })
);

app.post("/api/payments/webhook", express.raw({ type: "application/json" }), stripeWebhook);

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "online",
    service: "IITU Dormitory Backend"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/applications", applicationsRoutes);
app.use("/api/rooms", roomsRoutes);
app.use("/api/roommates", roommateRoutes);
app.use("/api/complaints", complaintsRoutes);
app.use("/api/students", studentsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/payments", paymentRoutes);

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

await connectDB();

await Room.init();
await User.init();
await Payment.init();

const server = app.listen(PORT, "127.0.0.1", () => {
  console.log("Backend started successfully");
  console.log("Backend URL: http://127.0.0.1:" + PORT);
  console.log("Server address:", server.address());
  console.log("Process ID:", process.pid);
});

server.on("error", (error) => {
  console.error("SERVER ERROR:", error);
  process.exit(1);
});

server.on("close", () => {
  console.log("SERVER CLOSED");
});
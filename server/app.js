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

import Room from "./models/Room.js";

dotenv.config();

const app = express();

const PORT = process.env.BACKEND_PORT || 5001;

app.use(
  cors({
    origin: "http://localhost:5173"
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "online",
    service: "IITU Dormitory Backend"
  });
});

app.use("/api/auth", authRoutes);

app.use(
  "/api/applications",
  applicationsRoutes
);

app.use("/api/rooms", roomsRoutes);

app.use("/api/roommates", roommateRoutes);

app.use("/api/complaints", complaintsRoutes);

app.use("/api/students", studentsRoutes);

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

await connectDB();

await Room.init();

app.listen(PORT, () => {
  console.log(
    `Backend running on http://localhost:${PORT}`
  );
});
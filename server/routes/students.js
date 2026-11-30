import express from "express";

import User from "../models/User.js";
import Application from "../models/Application.js";
import Room from "../models/Room.js";

import {
  protect,
  adminOnly
} from "../middleware/auth.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/", async (req, res) => {
  try {
    const [students, applications, rooms] =
      await Promise.all([
        User.find({ role: "student" })
          .select(
            "fullName iin email phone program createdAt"
          )
          .sort({ createdAt: -1 })
          .lean(),

        Application.find()
          .select(
            "owner studentId course program registrationCity status createdAt"
          )
          .sort({ createdAt: -1, _id: -1 })
          .lean(),

        Room.find()
          .select(
            "house number floor price residents"
          )
          .lean()
      ]);

    const applicationMap = new Map();
    const roomMap = new Map();

    for (const application of applications) {
      const ownerId = String(application.owner);

      if (!applicationMap.has(ownerId)) {
        applicationMap.set(
          ownerId,
          application
        );
      }
    }

    for (const room of rooms) {
      for (const resident of room.residents) {
        roomMap.set(String(resident), room);
      }
    }

    const result = students.map((student) => {
      const id = String(student._id);

      const application =
        applicationMap.get(id);

      const room = roomMap.get(id);

      return {
        id,

        fullName: student.fullName,
        iin: student.iin,
        email: student.email,

        phone: student.phone || "",

        program:
          application?.program ||
          student.program ||
          "",

        studentId:
          application?.studentId || "",

        course:
          application?.course || "",

        registrationCity:
          application?.registrationCity || "",

        applicationStatus:
          application?.status ||
          "Not submitted",

        accommodationStatus: room
          ? "Assigned"
          : "Not assigned",

        room: room
          ? {
              id: String(room._id),
              house: room.house,
              number: room.number,
              floor: room.floor,
              price: room.price
            }
          : null,

        createdAt: student.createdAt
      };
    });

    res.json(result);

  } catch (error) {
    console.error(
      "Students loading error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to load students"
    });
  }
});

export default router;
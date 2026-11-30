
import express from "express";
import mongoose from "mongoose";
import Room from "../models/Room.js";
import { notifyUser } from "../services/notificationService.js";
import Application from "../models/Application.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function roomData(body) {
  const data = {
    house: Number(body.house),
    number: String(body.number || "").trim(),
    floor: Number(body.floor),
    capacity: Number(body.capacity),
    price: Number(body.price)
  };

  if (
    ![1, 2, 3].includes(data.house) ||
    !data.number ||
    data.number.length > 30 ||
    !Number.isInteger(data.floor) ||
    data.floor < 1 ||
    !Number.isInteger(data.capacity) ||
    data.capacity < 1 ||
    data.capacity > 10 ||
    !Number.isFinite(data.price) ||
    data.price < 0
  ) {
    return null;
  }

  return data;
}

router.get("/", async (req, res) => {
  try {
    const rooms = await Room.find()
      .sort({ house: 1, floor: 1, number: 1 })
      .populate("residents", "fullName")
      .lean();

    const result = rooms.map(room => ({
      id: room._id,
      house: room.house,
      number: room.number,
      floor: room.floor,
      capacity: room.capacity,
      price: room.price,
      occupied: room.residents.length,
      available: room.capacity - room.residents.length,

      myRoom: room.residents.some(
        student =>
          String(student._id) === String(req.user._id)
      ),

      residents:
        req.user.role === "admin"
          ? room.residents
          : []
    }));

    res.json(result);

  } catch (error) {
    res.status(500).json({
      message: "Cannot load rooms"
    });
  }
});

router.get("/eligible", adminOnly, async (req, res) => {
  try {
    const occupied = await Room.distinct("residents");

    const applications = await Application.find({
      status: "Approved",
      owner: { $nin: occupied }
    })
      .populate("owner", "fullName role")
      .sort({ createdAt: -1 });

    const students = new Map();

    for (const application of applications) {
      if (
        application.owner &&
        application.owner.role === "student"
      ) {
        const id = String(application.owner._id);

        if (!students.has(id)) {
          students.set(id, {
            id,
            fullName: application.owner.fullName,
            studentId: application.studentId
          });
        }
      }
    }

    res.json([...students.values()]);

  } catch (error) {
    res.status(500).json({
      message: "Cannot load eligible students"
    });
  }
});

router.post("/", adminOnly, async (req, res) => {
  try {
    const data = roomData(req.body);

    if (!data) {
      return res.status(400).json({
        message: "Invalid room information"
      });
    }

    const room = await Room.create(data);

    res.status(201).json(room);

  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      message:
        error.code === 11000
          ? "Room already exists"
          : "Cannot create room"
    });
  }
});

router.patch("/:id", adminOnly, async (req, res) => {
  try {
    const data = roomData(req.body);

    if (!validId(req.params.id) || !data) {
      return res.status(400).json({
        message: "Invalid room information"
      });
    }

    const room = await Room.findOneAndUpdate(
      {
        _id: req.params.id,
        $expr: {
          $lte: [
            { $size: "$residents" },
            data.capacity
          ]
        }
      },
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!room) {
      return res.status(409).json({
        message: "Room not found or capacity is too small"
      });
    }

    res.json(room);

  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      message: "Cannot update room"
    });
  }
});

router.post("/:id/assign", adminOnly, async (req, res) => {
  try {
    const { studentId } = req.body;

    if (!validId(req.params.id) || !validId(studentId)) {
      return res.status(400).json({
        message: "Invalid ID"
      });
    }

    const approved = await Application.exists({
      owner: studentId,
      status: "Approved"
    });

    if (!approved) {
      return res.status(403).json({
        message: "Student has no approved application"
      });
    }

    const existing = await Room.exists({
      residents: studentId
    });

    if (existing) {
      return res.status(409).json({
        message: "Student already has a room"
      });
    }

    const room = await Room.findOneAndUpdate(
      {
        _id: req.params.id,
        residents: { $ne: studentId },
        $expr: {
          $lt: [
            { $size: "$residents" },
            "$capacity"
          ]
        }
      },
      {
        $addToSet: {
          residents: studentId
        }
      },
      { new: true }
    );

    if (!room) {
      return res.status(409).json({
        message: "Room is full or unavailable"
      });
    }

    await notifyUser(
      studentId,
      "Room assigned",
      `You have been assigned to House ${room.house}, Room ${room.number}.`,
      "room",
      "/rooms"
    );

    res.json(room);

  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      message:
        error.code === 11000
          ? "Student already has a room"
          : "Cannot assign student"
    });
  }
});

router.delete(
  "/:id/residents/:studentId",
  adminOnly,
  async (req, res) => {
    try {
      if (
        !validId(req.params.id) ||
        !validId(req.params.studentId)
      ) {
        return res.status(400).json({
          message: "Invalid ID"
        });
      }

      const room = await Room.findOneAndUpdate(
        {
          _id: req.params.id,
          residents: req.params.studentId
        },
        {
          $pull: {
            residents: req.params.studentId
          }
        },
        { new: true }
      );

      if (!room) {
        return res.status(404).json({
          message: "Room not found"
        });
      }

      await notifyUser(
        req.params.studentId,
        "Accommodation updated",
        `Your assignment to Room ${room.number} has been removed.`,
        "room",
        "/rooms"
      );

      res.json(room);

    } catch (error) {
      res.status(500).json({
        message: "Cannot remove student"
      });
    }
  }
);

router.delete("/:id", adminOnly, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid ID"
      });
    }

    const room = await Room.findOneAndDelete({
      _id: req.params.id,
      residents: { $size: 0 }
    });

    if (!room) {
      return res.status(409).json({
        message: "Room is occupied or does not exist"
      });
    }

    res.json({ success: true });

  } catch (error) {
    res.status(500).json({
      message: "Cannot delete room"
    });
  }
});

export default router;

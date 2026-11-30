import express from "express";
import mongoose from "mongoose";

import Notification from "../models/Notification.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const filter = {
      recipient: req.user._id
    };

    const [notifications, unreadCount] =
      await Promise.all([
        Notification.find(filter)
          .sort({ createdAt: -1 })
          .limit(100)
          .lean(),

        Notification.countDocuments({
          ...filter,
          read: false
        })
      ]);

    res.json({
      notifications,
      unreadCount
    });

  } catch (error) {
    res.status(500).json({
      message: "Cannot load notifications"
    });
  }
});

router.patch("/read-all", async (req, res) => {
  try {
    await Notification.updateMany(
      {
        recipient: req.user._id,
        read: false
      },
      {
        $set: { read: true }
      }
    );

    res.json({ success: true });

  } catch (error) {
    res.status(500).json({
      message: "Cannot update notifications"
    });
  }
});

router.patch("/:id/read", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid notification ID"
      });
    }

    const notification =
      await Notification.findOneAndUpdate(
        {
          _id: req.params.id,
          recipient: req.user._id
        },
        {
          $set: { read: true }
        },
        {
          new: true
        }
      );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found"
      });
    }

    res.json(notification);

  } catch (error) {
    res.status(500).json({
      message: "Cannot update notification"
    });
  }
});

export default router;
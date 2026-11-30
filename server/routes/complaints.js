import express from "express";
import mongoose from "mongoose";

import Complaint from "../models/Complaint.js";
import { notifyAdmins, notifyUser } from "../services/notificationService.js";
import {
  protect,
  adminOnly
} from "../middleware/auth.js";

const router = express.Router();

const categories = [
  "Cleaning",
  "Maintenance",
  "Internet",
  "Noise",
  "Security",
  "Other"
];

const statuses = [
  "Pending",
  "In Progress",
  "Resolved",
  "Rejected"
];

router.use(protect);

router.post("/", async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Student access required"
      });
    }

    const {
      category,
      subject,
      description
    } = req.body;

    if (!categories.includes(category)) {
      return res.status(400).json({
        message: "Invalid category"
      });
    }

    if (
      typeof subject !== "string" ||
      !subject.trim() ||
      subject.trim().length > 100 ||
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 2000
    ) {
      return res.status(400).json({
        message: "Enter a valid subject and description"
      });
    }

    const complaint = await Complaint.create({
      owner: req.user._id,
      author: req.user.fullName,
      email: req.user.email,
      category,
      subject: subject.trim(),
      description: description.trim(),
      status: "Pending"
    });

    await notifyAdmins(
      "New complaint",
      `${req.user.fullName} submitted a complaint.`,
      "complaint",
      "/complaints"
    );

    res.status(201).json(complaint);

  } catch (error) {
    console.error(
      "Complaint creation error:",
      error.message
    );

    res.status(500).json({
      message: "Failed to submit complaint"
    });
  }
});

router.get("/my", async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Student access required"
      });
    }

    const complaints = await Complaint.find({
      owner: req.user._id
    }).sort({ createdAt: -1 });

    res.json(complaints);

  } catch (error) {
    res.status(500).json({
      message: "Failed to load complaints"
    });
  }
});

router.get("/", adminOnly, async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .sort({ createdAt: -1 });

    res.json(complaints);

  } catch (error) {
    res.status(500).json({
      message: "Failed to load complaints"
    });
  }
});

router.patch(
  "/:id",
  adminOnly,
  async (req, res) => {
    try {
      const { id } = req.params;
      const {
        status,
        adminResponse
      } = req.body;

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          message: "Invalid complaint ID"
        });
      }

      if (!statuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid status"
        });
      }

      if (
        typeof adminResponse !== "string" ||
        adminResponse.length > 2000
      ) {
        return res.status(400).json({
          message: "Invalid administrator response"
        });
      }

      const complaint =
        await Complaint.findByIdAndUpdate(
          id,
          {
            $set: {
              status,
              adminResponse: adminResponse.trim()
            }
          },
          {
            new: true,
            runValidators: true
          }
        );

      if (!complaint) {
        return res.status(404).json({
          message: "Complaint not found"
        });
      }

      await notifyUser(
        complaint.owner,
        "Complaint updated",
        `Your complaint status is now ${complaint.status}.`,
        "complaint",
        "/complaints"
      );

      res.json(complaint);

    } catch (error) {
      console.error(
        "Complaint update error:",
        error.message
      );

      res.status(500).json({
        message: "Failed to update complaint"
      });
    }
  }
);

export default router;
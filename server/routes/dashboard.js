import express from "express";

import User from "../models/User.js";
import Application from "../models/Application.js";
import Room from "../models/Room.js";
import Complaint from "../models/Complaint.js";

import {
  protect,
  adminOnly
} from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

const applicationStatuses = [
  "Pending",
  "Under review",
  "Approved",
  "Rejected"
];

const complaintStatuses = [
  "Pending",
  "In Progress",
  "Resolved",
  "Rejected"
];

function countStatuses(items, statuses) {
  return statuses.map(status => ({
    name: status,
    value: items.filter(
      item => item.status === status
    ).length
  }));
}

// ADMIN DASHBOARD

router.get("/admin", adminOnly, async (req, res) => {
  try {
    const [
      students,
      applications,
      rooms,
      complaints
    ] = await Promise.all([
      User.find({ role: "student" })
        .select("createdAt")
        .lean(),

      Application.find()
        .select("fullName category status createdAt")
        .sort({ createdAt: -1 })
        .lean(),

      Room.find()
        .select("house capacity residents")
        .lean(),

      Complaint.find()
        .select("author subject status createdAt")
        .sort({ createdAt: -1 })
        .lean()
    ]);

    const capacity = rooms.reduce(
      (sum, room) => sum + room.capacity,
      0
    );

    const occupied = rooms.reduce(
      (sum, room) =>
        sum + room.residents.length,
      0
    );

    const occupancyRate = capacity
      ? Math.round(occupied / capacity * 100)
      : 0;

    const monthlyActivity = [];

    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const start = new Date(
        now.getFullYear(),
        now.getMonth() - i,
        1
      );

      const end = new Date(
        start.getFullYear(),
        start.getMonth() + 1,
        1
      );

      const inMonth = item => {
        const date = new Date(item.createdAt);
        return date >= start && date < end;
      };

      monthlyActivity.push({
        month: start.toLocaleDateString(
          "en-US",
          { month: "short", year: "2-digit" }
        ),

        students: students.filter(inMonth).length,

        applications:
          applications.filter(inMonth).length,

        complaints:
          complaints.filter(inMonth).length
      });
    }

    const houses = [1, 2, 3].map(house => {
      const houseRooms = rooms.filter(
        room => room.house === house
      );

      const total = houseRooms.reduce(
        (sum, room) => sum + room.capacity,
        0
      );

      const used = houseRooms.reduce(
        (sum, room) =>
          sum + room.residents.length,
        0
      );

      return {
        name: `House ${house}`,
        occupied: used,
        available: Math.max(0, total - used)
      };
    });

    res.json({
      statistics: {
        totalStudents: students.length,
        totalApplications: applications.length,
        totalRooms: rooms.length,
        totalBeds: capacity,
        occupiedBeds: occupied,
        availableBeds: Math.max(0, capacity - occupied),
        occupancyRate,

        pendingApplications: applications.filter(
          a => ["Pending", "Under review"].includes(a.status)
        ).length,

        approvedApplications: applications.filter(
          a => a.status === "Approved"
        ).length,

        totalComplaints: complaints.length,

        openComplaints: complaints.filter(
          c => ["Pending", "In Progress"].includes(c.status)
        ).length,

        resolvedComplaints: complaints.filter(
          c => c.status === "Resolved"
        ).length
      },

      applicationStatuses: countStatuses(
        applications,
        applicationStatuses
      ),

      complaintStatuses: countStatuses(
        complaints,
        complaintStatuses
      ),

      monthlyActivity,
      houses,

      recentApplications: applications.slice(0, 5),

      recentComplaints: complaints.slice(0, 5)
    });

  } catch (error) {
    console.error("Dashboard error:", error.message);

    res.status(500).json({
      message: "Failed to load dashboard statistics"
    });
  }
});

// STUDENT DASHBOARD

router.get("/student", async (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({
      message: "Student access required"
    });
  }

  try {
    const owner = req.user._id;

    const [
      applications,
      room,
      complaints
    ] = await Promise.all([
      Application.find({ owner })
        .select("fullName category status aiStatus createdAt")
        .sort({ createdAt: -1, _id: -1 })
        .lean(),

      Room.findOne({ residents: owner })
        .select("house number floor price")
        .lean(),

      Complaint.find({ owner })
        .select("subject status adminResponse createdAt")
        .sort({ createdAt: -1 })
        .lean()
    ]);

    res.json({
      fullName: req.user.fullName,

      latestApplication: applications[0] || null,

      applications: applications.slice(0, 5),

      room: room || null,

      statistics: {
        totalApplications: applications.length,

        totalComplaints: complaints.length,

        openComplaints: complaints.filter(
          c => ["Pending", "In Progress"].includes(c.status)
        ).length,

        resolvedComplaints: complaints.filter(
          c => c.status === "Resolved"
        ).length
      },

      recentComplaints: complaints.slice(0, 5)
    });

  } catch (error) {
    console.error("Student dashboard:", error.message);

    res.status(500).json({
      message: "Failed to load student dashboard"
    });
  }
});

export default router;
import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../models/User.js";

import {
  protect,
  adminOnly
} from "../middleware/auth.js";

import {
  notifyAdmins
} from "../services/notificationService.js";

const router = express.Router();

router.use(protect, adminOnly);

const memberFields =
  "fullName email phone position avatar role isActive createdAt";

function formatMember(user, currentUserId) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone || "",
    position: user.position || "Administrator",
    avatar: user.avatar || "",
    role: user.role,
    isActive: user.isActive !== false,
    isCurrentUser:
      String(user._id) === String(currentUserId),
    createdAt: user.createdAt
  };
}

function validPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password) &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function validateProfile(body) {
  const {
    fullName,
    email,
    phone = "",
    position = "Administrator"
  } = body;

  if (
    ![fullName, email, phone, position].every(
      value => typeof value === "string"
    )
  ) {
    return null;
  }

  const profile = {
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    position: position.trim() || "Administrator"
  };

  if (
    !profile.fullName ||
    profile.fullName.length > 120 ||
    profile.email.length > 254 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.email) ||
    profile.phone.length > 30 ||
    profile.position.length > 100
  ) {
    return null;
  }

  return profile;
}

function validAvatar(avatar) {
  return (
    typeof avatar === "string" &&
    (
      avatar === "" ||
      (
        avatar.length <= 85000 &&
        /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)
      )
    )
  );
}

function handleError(res, error) {
  console.error("Team error:", error.message);

  return res.status(
    error.code === 11000 ? 409 : 500
  ).json({
    message: error.code === 11000
      ? "A user with this IIN or email already exists"
      : "Team operation failed"
  });
}

// GET ALL ADMINISTRATORS

router.get("/", async (req, res) => {
  try {
    const members = await User.find({
      role: "admin"
    })
      .select(memberFields)
      .sort({ createdAt: -1 })
      .lean();

    res.json(
      members.map(member =>
        formatMember(member, req.user._id)
      )
    );

  } catch (error) {
    handleError(res, error);
  }
});

// CREATE ADMINISTRATOR

router.post("/", async (req, res) => {
  try {
    const profile = validateProfile(req.body);

    const {
      iin,
      password,
      avatar = ""
    } = req.body;

    if (!profile) {
      return res.status(400).json({
        message: "Enter valid member information"
      });
    }

    if (
      typeof iin !== "string" ||
      !/^\d{12}$/.test(iin)
    ) {
      return res.status(400).json({
        message: "IIN must contain 12 digits"
      });
    }

    if (!validPassword(password)) {
      return res.status(400).json({
        message: "Password does not meet requirements"
      });
    }

    if (!validAvatar(avatar)) {
      return res.status(400).json({
        message: "Invalid profile photo"
      });
    }

    const existing = await User.findOne({
      $or: [
        { iin },
        { email: profile.email }
      ]
    });

    if (existing) {
      return res.status(409).json({
        message: "A user with this IIN or email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    const member = await User.create({
      ...profile,
      iin,
      password: hashedPassword,
      avatar,
      role: "admin",
      isActive: true
    });

    await notifyAdmins(
      "New team member",
      `${member.fullName} joined the dormitory administration team.`,
      "registration",
      "/team"
    );

    res.status(201).json(
      formatMember(member, req.user._id)
    );

  } catch (error) {
    handleError(res, error);
  }
});

// GET ONE MEMBER

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid member ID"
      });
    }

    const member = await User.findOne({
      _id: req.params.id,
      role: "admin"
    }).select(memberFields);

    if (!member) {
      return res.status(404).json({
        message: "Team member not found"
      });
    }

    res.json(
      formatMember(member, req.user._id)
    );

  } catch (error) {
    handleError(res, error);
  }
});

// EDIT MEMBER

router.patch("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid member ID"
      });
    }

    const profile = validateProfile(req.body);

    if (!profile) {
      return res.status(400).json({
        message: "Enter valid member information"
      });
    }

    const updates = { ...profile };

    if (req.body.avatar !== undefined) {
      if (!validAvatar(req.body.avatar)) {
        return res.status(400).json({
          message: "Invalid profile photo"
        });
      }

      updates.avatar = req.body.avatar;
    }

    const member = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "admin"
      },
      {
        $set: updates
      },
      {
        new: true,
        runValidators: true
      }
    ).select(memberFields);

    if (!member) {
      return res.status(404).json({
        message: "Team member not found"
      });
    }

    res.json(
      formatMember(member, req.user._id)
    );

  } catch (error) {
    handleError(res, error);
  }
});

// ACTIVATE OR DEACTIVATE MEMBER

router.patch("/:id/status", async (req, res) => {
  try {
    const { isActive } = req.body;

    if (
      !mongoose.isValidObjectId(req.params.id) ||
      typeof isActive !== "boolean"
    ) {
      return res.status(400).json({
        message: "Invalid status request"
      });
    }

    if (
      String(req.params.id) ===
      String(req.user._id)
    ) {
      return res.status(400).json({
        message: "You cannot deactivate your own account"
      });
    }

    const member = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "admin"
      },
      {
        $set: { isActive },
        $inc: { tokenVersion: 1 }
      },
      {
        new: true,
        runValidators: true
      }
    ).select(memberFields);

    if (!member) {
      return res.status(404).json({
        message: "Team member not found"
      });
    }

    res.json(
      formatMember(member, req.user._id)
    );

  } catch (error) {
    handleError(res, error);
  }
});

// RESET MEMBER PASSWORD

router.patch("/:id/password", async (req, res) => {
  try {
    const { password } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid member ID"
      });
    }

    if (
      String(req.params.id) ===
      String(req.user._id)
    ) {
      return res.status(400).json({
        message: "You cannot reset your own password here"
      });
    }

    if (!validPassword(password)) {
      return res.status(400).json({
        message: "Password does not meet requirements"
      });
    }

    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    const member = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "admin"
      },
      {
        $set: {
          password: hashedPassword
        },
        $inc: {
          tokenVersion: 1
        }
      }
    );

    if (!member) {
      return res.status(404).json({
        message: "Team member not found"
      });
    }

    res.json({
      success: true,
      message: "Password updated successfully"
    });

  } catch (error) {
    handleError(res, error);
  }
});

export default router;
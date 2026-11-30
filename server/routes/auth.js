import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { notifyAdmins } from "../services/notificationService.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    iin: user.iin,
    email: user.email,
    role: user.role,
    phone: user.phone,
    program: user.program,
    avatar: user.avatar
  };
}

function createToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      version: user.tokenVersion ?? 0
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/register", async (req, res) => {
  try {
    const { fullName, iin, email, password } = req.body;

    if (
      ![fullName, iin, email, password].every(
        value => typeof value === "string" && value.trim()
      )
    ) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (!/^\d{12}$/.test(iin)) {
      return res.status(400).json({
        message: "IIN must contain 12 digits"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^@\s]+@dormitory\.iitu\.edu\.kz$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Use your dormitory.iitu.edu.kz email"
      });
    }

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/\d/.test(password) ||
      !/[^A-Za-z0-9]/.test(password) ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Password does not meet requirements"
      });
    }

    const existingUser = await User.findOne({
      $or: [{ iin }, { email: normalizedEmail }]
    });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullName: fullName.trim(),
      iin,
      email: normalizedEmail,
      password: hashedPassword,
      role: "student"
    });

    await notifyAdmins(
      "New student registered",
      `${user.fullName} registered in the dormitory system.`,
      "registration",
      "/students"
    );

    res.status(201).json({
      token: createToken(user),
      user: publicUser(user)
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(error.code === 11000 ? 409 : 500).json({
      message: error.code === 11000
        ? "User already exists"
        : "Registration failed"
    });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { iin, password } = req.body;

    if (
      typeof iin !== "string" ||
      !/^\d{12}$/.test(iin) ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Enter a valid IIN and password"
      });
    }

    const user = await User.findOne({ iin })
      .select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Invalid IIN or password"
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account has been deactivated"
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      user.password
    );

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid IIN or password"
      });
    }

    res.json({
      token: createToken(user),
      user: publicUser(user)
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Login failed"
    });
  }
});

router.get("/me", protect, (req, res) => {
  res.json(publicUser(req.user));
});

export default router;
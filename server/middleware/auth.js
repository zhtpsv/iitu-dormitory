import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authorization required"
      });
    }

    const token = header.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"]
      }
    );

    const user = await User.findById(
      decoded.id || decoded.userId || decoded.sub
    ).select("-password -passwordHash");

    if (!user) {
      return res.status(401).json({
        message: "User not found"
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account has been deactivated"
      });
    }

    if (
      (decoded.version ?? 0) !==
      (user.tokenVersion ?? 0)
    ) {
      return res.status(401).json({
        message: "Session expired. Please log in again."
      });
    }

    req.user = user;

    next();

  } catch {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Administrator access required"
    });
  }

  next();
};
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },

    iin: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{12}$/
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student"
    },

    phone: {
      type: String,
      default: ""
    },

    program: {
      type: String,
      default: ""
    },

    avatar: {
      type: String,
      default: ""
    },

    position: {
      type: String,
      default: "Administrator"
    },

    isActive: {
      type: Boolean,
      default: true
    },

    tokenVersion: {
      type: Number,
      default: 0
    }
  },

  {
    timestamps: true
  }
);

export default mongoose.model("User", userSchema);
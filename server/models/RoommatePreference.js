import mongoose from "mongoose";

const roommatePreferenceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    sleep: {
      type: String,
      enum: ["Early bird", "Night owl", "Flexible"],
      required: true
    },
    clean: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    noise: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    guests: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    smoking: {
      type: String,
      enum: ["Yes", "No"],
      required: true
    },
    active: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model(
  "RoommatePreference",
  roommatePreferenceSchema
);
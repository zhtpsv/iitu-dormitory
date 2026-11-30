import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    author: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true
    },

    category: {
      type: String,
      enum: [
        "Cleaning",
        "Maintenance",
        "Internet",
        "Noise",
        "Security",
        "Other"
      ],
      required: true
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "In Progress",
        "Resolved",
        "Rejected"
      ],
      default: "Pending"
    },

    adminResponse: {
      type: String,
      default: "",
      maxlength: 2000
    }
  },

  {
    timestamps: true,

    toJSON: {
      transform(doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export default mongoose.model(
  "Complaint",
  complaintSchema
);
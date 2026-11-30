
import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    house: {
      type: Number,
      enum: [1, 2, 3],
      required: true
    },

    number: {
      type: String,
      required: true,
      trim: true
    },

    floor: {
      type: Number,
      required: true,
      min: 1
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 10
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    residents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ]
  },
  {
    timestamps: true
  }
);

roomSchema.index(
  { house: 1, number: 1 },
  { unique: true }
);

roomSchema.index(
  { residents: 1 },
  {
    unique: true,
    partialFilterExpression: {
      "residents.0": { $exists: true }
    }
  }
);

export default mongoose.model("Room", roomSchema);

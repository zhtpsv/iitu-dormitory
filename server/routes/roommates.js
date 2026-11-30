import express from "express";
import RoommatePreference from "../models/RoommatePreference.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.use((req, res, next) => {
  if (req.user.role !== "student") {
    return res.status(403).json({
      message: "Student access required"
    });
  }

  next();
});

// Prepare data for the ML model
function preparePreferences(student) {
  return {
    sleep: student.sleep,
    clean: student.clean,
    noise: student.noise,
    guests: student.guests,
    smoking: student.smoking
  };
}

// Request prediction from FastAPI
async function predictCompatibility(me, candidate) {
  const ML_API_URL =
    process.env.ML_API_URL || "http://127.0.0.1:8000";

  const response = await fetch(`${ML_API_URL}/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      student_a: preparePreferences(me),
      student_b: preparePreferences(candidate)
    }),
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    throw new Error(`ML API error: ${response.status}`);
  }

  const result = await response.json();

  if (
    !Number.isFinite(result.matchScore) ||
    result.matchScore < 0 ||
    result.matchScore > 100 ||
    result.method !== "machine_learning"
  ) {
    throw new Error("Invalid ML prediction");
  }

  return result;
}

// Get current student preferences
router.get("/me", async (req, res) => {
  try {
    const preferences = await RoommatePreference.findOne({
      user: req.user._id
    });

    res.json(preferences);
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: "Cannot load preferences"
    });
  }
});

// Save student preferences
router.put("/me", async (req, res) => {
  try {
    const {
      sleep,
      clean,
      noise,
      guests,
      smoking,
      active
    } = req.body;

    const validSleep = [
      "Early bird",
      "Night owl",
      "Flexible"
    ].includes(sleep);

    const validSmoking = ["Yes", "No"].includes(smoking);

    const validNumbers = [clean, noise, guests].every(
      value =>
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 5
    );

    if (
      !validSleep ||
      !validSmoking ||
      !validNumbers ||
      typeof active !== "boolean"
    ) {
      return res.status(400).json({
        message: "Invalid preferences"
      });
    }

    const preferences =
      await RoommatePreference.findOneAndUpdate(
        { user: req.user._id },
        {
          $set: {
            sleep,
            clean,
            noise,
            guests,
            smoking,
            active
          }
        },
        {
          new: true,
          upsert: true,
          runValidators: true
        }
      );

    res.json(preferences);
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: "Cannot save preferences"
    });
  }
});

// Find compatible roommates using ML
router.get("/matches", async (req, res) => {
  try {
    const me = await RoommatePreference.findOne({
      user: req.user._id
    });

    if (!me || !me.active) {
      return res.json([]);
    }

    const candidates = await RoommatePreference.find({
      user: { $ne: req.user._id },
      active: true
    }).populate("user", "fullName role isActive");

    const eligibleCandidates = candidates.filter(
      candidate =>
        candidate.user &&
        candidate.user.role === "student" &&
        candidate.user.isActive !== false
    );

    const matches = [];

    try {
      const batchSize = 10;

      for (
        let i = 0;
        i < eligibleCandidates.length;
        i += batchSize
      ) {
        const batch = eligibleCandidates.slice(
          i,
          i + batchSize
        );

        const results = await Promise.all(
          batch.map(async candidate => {
            const prediction =
              await predictCompatibility(me, candidate);

            return {
              id: candidate.user._id.toString(),
              name: candidate.user.fullName,
              sleep: candidate.sleep,
              clean: candidate.clean,
              noise: candidate.noise,
              guests: candidate.guests,
              smoking: candidate.smoking,
              matchScore: prediction.matchScore,
              compatibilityLevel:
                prediction.compatibilityLevel,
              model: prediction.model,
              method: prediction.method,
              datasetType: prediction.datasetType,
              features: prediction.features
            };
          })
        );

        matches.push(...results);
      }
    } catch (error) {
      console.error("ML prediction error:", error.message);

      return res.status(503).json({
        message:
          "ML service is unavailable. Please try again later."
      });
    }

    matches.sort((a, b) => b.matchScore - a.matchScore);

    res.json(matches);
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: "Cannot load roommate matches"
    });
  }
});

export default router;
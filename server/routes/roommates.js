
import express from "express";
import RoommatePreference from "../models/RoommatePreference.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");

  if (req.user.role !== "student") {
    return res.status(403).json({
      message: "Student access required"
    });
  }

  next();
});

const SLEEP_OPTIONS = [
  "Early bird",
  "Night owl",
  "Flexible"
];

const STUDY_OPTIONS = [
  "Morning",
  "Afternoon",
  "Evening",
  "Flexible"
];

const SMOKING_OPTIONS = ["Yes", "No"];

function validatePreferences(student) {
  if (!student) return false;

  return (
    SLEEP_OPTIONS.includes(student.sleep) &&
    STUDY_OPTIONS.includes(student.study) &&
    SMOKING_OPTIONS.includes(student.smoking) &&
    [
      student.clean,
      student.noise,
      student.guests,
      student.personal_space
    ].every(
      value =>
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 5
    )
  );
}

function preparePreferences(student) {
  return {
    sleep: student.sleep,
    clean: student.clean,
    noise: student.noise,
    guests: student.guests,
    smoking: student.smoking,
    study: student.study,
    personal_space: student.personal_space
  };
}

async function predictCompatibility(me, candidate) {
  const mlUrl = (
    process.env.ML_API_URL ||
    "http://127.0.0.1:8000"
  ).trim().replace(/\/+$/, "");

  const response = await fetch(`${mlUrl}/predict`, {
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

  const validLevels = [
    "Excellent",
    "High",
    "Moderate",
    "Low"
  ];

  const expectedFeatures = [
    "sleep_mismatch",
    "clean_difference",
    "noise_difference",
    "guests_difference",
    "smoking_mismatch",
    "study_mismatch",
    "personal_space_difference"
  ];

  const validFeatures =
    result.features &&
    expectedFeatures.every(feature => {
      const value = result.features[feature];

      return (
        Number.isInteger(value) &&
        value >= 0 &&
        value <= (
          feature.endsWith("_mismatch") ? 1 : 4
        )
      );
    });

  if (
    !Number.isFinite(result.matchScore) ||
    result.matchScore < 0 ||
    result.matchScore > 100 ||
    result.method !== "machine_learning" ||
    result.numberOfFeatures !== 7 ||
    !validLevels.includes(result.compatibilityLevel) ||
    !validFeatures
  ) {
    throw new Error("Invalid ML prediction");
  }

  console.log(
    "[MATCHING] ML prediction:",
    result.matchScore,
    result.compatibilityLevel
  );

  return result;
}

router.get("/me", async (req, res) => {
  try {
    const preferences =
      await RoommatePreference.findOne({
        user: req.user._id
      });

    res.json(preferences);

  } catch (error) {
    console.error(
      "[MATCHING] Load error:",
      error.message
    );

    res.status(500).json({
      message: "Cannot load preferences"
    });
  }
});

router.put("/me", async (req, res) => {
  try {
    const {
      sleep,
      clean,
      noise,
      guests,
      smoking,
      study,
      personal_space,
      active
    } = req.body;

    const preferenceData = {
      sleep,
      clean,
      noise,
      guests,
      smoking,
      study,
      personal_space
    };

    if (
      !validatePreferences(preferenceData) ||
      typeof active !== "boolean"
    ) {
      return res.status(400).json({
        message:
          "Invalid preferences. Complete all seven parameters."
      });
    }

    const preferences =
      await RoommatePreference.findOneAndUpdate(
        {
          user: req.user._id
        },
        {
          $set: {
            ...preferenceData,
            active
          }
        },
        {
          returnDocument: "after",
          upsert: true,
          runValidators: true
        }
      );

    res.json(preferences);

  } catch (error) {
    console.error(
      "[MATCHING] Save error:",
      error.message
    );

    res.status(500).json({
      message: "Cannot save preferences"
    });
  }
});

router.get("/matches", async (req, res) => {
  try {
    const me =
      await RoommatePreference.findOne({
        user: req.user._id
      });

    if (!me) {
      return res.status(400).json({
        message: "Please save your preferences first."
      });
    }

    if (!me.active) {
      return res.json([]);
    }

    if (!validatePreferences(me)) {
      return res.status(400).json({
        message:
          "Please complete all seven roommate preferences.",
        code: "PREFERENCES_UPDATE_REQUIRED"
      });
    }

    const candidates =
      await RoommatePreference.find({
        user: {
          $ne: req.user._id
        },
        active: true
      }).populate(
        "user",
        "fullName role isActive"
      );

    const eligibleCandidates =
      candidates.filter(candidate => {
        return (
          candidate.user &&
          candidate.user.role === "student" &&
          candidate.user.isActive !== false &&
          validatePreferences(candidate)
        );
      });

    if (eligibleCandidates.length === 0) {
      console.log("[MATCHING] Matches found: 0");

      return res.json([]);
    }

    const matches = [];
    const batchSize = 10;

    try {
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
              await predictCompatibility(
                me,
                candidate
              );

            return {
              id: candidate.user._id.toString(),
              name: candidate.user.fullName,
              sleep: candidate.sleep,
              clean: candidate.clean,
              noise: candidate.noise,
              guests: candidate.guests,
              smoking: candidate.smoking,
              study: candidate.study,
              personal_space: candidate.personal_space,
              matchScore: prediction.matchScore,
              compatibilityLevel:
                prediction.compatibilityLevel,
              model: prediction.model,
              method: prediction.method,
              datasetType: prediction.datasetType,
              numberOfFeatures:
                prediction.numberOfFeatures,
              features: prediction.features
            };
          })
        );

        matches.push(...results);
      }

    } catch (error) {
      console.error(
        "[MATCHING] ML prediction error:",
        error.message
      );

      return res.status(503).json({
        message:
          "ML service is unavailable. Please try again later."
      });
    }

    matches.sort(
      (a, b) => b.matchScore - a.matchScore
    );

    console.log(
      "[MATCHING] Matches found:",
      matches.length
    );

    res.json(matches);

  } catch (error) {
    console.error(
      "[MATCHING] Search error:",
      error.message
    );

    res.status(500).json({
      message: "Cannot load roommate matches"
    });
  }
});

export default router;

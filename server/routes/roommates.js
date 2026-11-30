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

function calculateScore(me, candidate) {
  const sleepPenalty =
    me.sleep === candidate.sleep ||
    me.sleep === "Flexible" ||
    candidate.sleep === "Flexible"
      ? 0
      : 12;

  const score =
    100 -
    sleepPenalty -
    Math.abs(candidate.clean - me.clean) * 7 -
    Math.abs(candidate.noise - me.noise) * 8 -
    Math.abs(candidate.guests - me.guests) * 5 -
    (candidate.smoking === me.smoking ? 0 : 30);

  return Math.max(0, Math.min(100, Math.round(score)));
}

router.get("/me", async (req, res) => {
  try {
    const preferences = await RoommatePreference.findOne({
      user: req.user._id
    });

    res.json(preferences);
  } catch (error) {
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
    }).populate("user", "fullName role");

    const matches = candidates
      .filter(
        candidate =>
          candidate.user &&
          candidate.user.role === "student"
      )
      .map(candidate => ({
        id: candidate.user._id.toString(),
        name: candidate.user.fullName,
        sleep: candidate.sleep,
        clean: candidate.clean,
        noise: candidate.noise,
        guests: candidate.guests,
        smoking: candidate.smoking,
        matchScore: calculateScore(me, candidate)
      }))
      .sort((a, b) => b.matchScore - a.matchScore);

    res.json(matches);
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: "Cannot load roommate matches"
    });
  }
});

export default router;
import mongoose from "mongoose";

const StreakSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  workoutStreak: { type: Number, default: 0 },
  nutritionStreak: { type: Number, default: 0 },
  weightTrackerStreak: { type: Number, default: 0 },
  lastWorkoutDate: { type: String, default: "" }, // "YYYY-MM-DD"
  lastNutritionDate: { type: String, default: "" }, // "YYYY-MM-DD"
  lastWeightDate: { type: String, default: "" } // "YYYY-MM-DD"
});

export const Streak = mongoose.models.Streak || mongoose.model("Streak", StreakSchema);

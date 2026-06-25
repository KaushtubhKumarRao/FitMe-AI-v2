import mongoose from "mongoose";

const WorkoutPlanDaySchema = new mongoose.Schema({
  dayName: { type: String, required: true }, // e.g. "Day 1: Upper Body"
  exercises: [{
    name: { type: String, required: true },
    recommendation: { type: String, default: "" }, // e.g. "3 sets x 10 reps"
    instructions: { type: String, default: "" }
  }]
});

const WorkoutPlanSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  name: { type: String, required: true }, // e.g. "Strength Builder 3-Day Split"
  goal: { type: String, default: "" },
  days: [WorkoutPlanDaySchema],
  createdAt: { type: String, required: true }, // format "YYYY-MM-DD"
  // Upgraded AI Trainer Rich Fields
  summary: { type: String, default: "" },
  analysis: [{ type: String }],
  weeklySplit: [{ type: String }],
  weeklyProgression: { type: Object, default: {} },
  richDays: { type: Array, default: [] }
});

export const WorkoutPlan = mongoose.models.WorkoutPlan || mongoose.model("WorkoutPlan", WorkoutPlanSchema);

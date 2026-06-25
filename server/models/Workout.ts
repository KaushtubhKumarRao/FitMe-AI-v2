import mongoose from "mongoose";

const ExerciseLogSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sets: { type: Number, default: 0 },
  reps: { type: Number, default: 0 },
  weight: { type: Number, default: 0 }, // in kgs or lbs
  durationMinutes: { type: Number, default: 0 },
  caloriesBurned: { type: Number, default: 0 }
});

const WorkoutSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  date: { type: String, required: true }, // Format "YYYY-MM-DD"
  exercises: [ExerciseLogSchema],
  totalDuration: { type: Number, default: 0 },
  totalCaloriesBurned: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export const Workout = mongoose.models.Workout || mongoose.model("Workout", WorkoutSchema);

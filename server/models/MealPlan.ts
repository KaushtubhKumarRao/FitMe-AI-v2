import mongoose from "mongoose";

const MealPlanItemSchema = new mongoose.Schema({
  mealName: { type: String, required: true }, // e.g. "Breakfast"
  description: { type: String, required: true },
  macros: {
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 }
  }
});

const MealPlanSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  name: { type: String, required: true }, // e.g. "Ketogenic Cutting Diet"
  targetGoal: { type: String, default: "" },
  meals: [MealPlanItemSchema],
  createdAt: { type: String, required: true } // "YYYY-MM-DD"
});

export const MealPlan = mongoose.models.MealPlan || mongoose.model("MealPlan", MealPlanSchema);

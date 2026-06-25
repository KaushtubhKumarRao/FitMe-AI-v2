import mongoose from "mongoose";

const FoodItemLogSchema = new mongoose.Schema({
  name: { type: String, required: true },
  calories: { type: Number, required: true },
  protein: { type: Number, default: 0 },
  carbs: { type: Number, default: 0 },
  fat: { type: Number, default: 0 },
  servings: { type: Number, default: 1 },
  servingSize: { type: String, default: "" }
});

const FoodLogSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  mealType: { type: String, required: true }, // e.g. "Breakfast", "Lunch", "Dinner", "Snack"
  date: { type: String, required: true }, // "YYYY-MM-DD"
  foods: [FoodItemLogSchema],
  totalCalories: { type: Number, default: 0 },
  totalProtein: { type: Number, default: 0 },
  totalCarbs: { type: Number, default: 0 },
  totalFat: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export const FoodLog = mongoose.models.FoodLog || mongoose.model("FoodLog", FoodLogSchema);

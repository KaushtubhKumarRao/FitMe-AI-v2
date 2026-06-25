import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  name: { type: String, default: "" },
  age: { type: Number, default: 28 },
  height: { type: Number, default: 175 }, // cms
  weight: { type: Number, default: 70 },  // kgs
  gender: { type: String, default: "Male" },
  goal: { type: String, default: "Maintenance" },
  activityLevel: { type: Number, default: 1.55 },
  bmr: { type: Number, default: 0 },
  tdee: { type: Number, default: 0 },
  targetCalories: { type: Number, default: 2200 },
  targetProtein: { type: Number, default: 150 },
  targetCarbs: { type: Number, default: 250 },
  targetFat: { type: Number, default: 70 },
  lastLogin: { type: Date, default: null },
  resetPasswordToken: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

export const User = mongoose.models.User || mongoose.model("User", UserSchema);

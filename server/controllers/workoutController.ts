import { Response } from "express";
import { DBService } from "../services/dbService.js";
import { AuthenticatedRequest } from "../middleware/auth.js";
import { awardXP, auditAchievements } from "./dashboardController.js";
import { CalculatorService } from "../services/calculatorService.js";
const calculatorService = CalculatorService as any;

function isYesterday(lastDateStr?: string, todayDateStr?: string) {
  if (!lastDateStr || !todayDateStr) return false;
  const last = new Date(lastDateStr);
  const today = new Date(todayDateStr);
  const diffTime = Math.abs(today.getTime() - last.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= 1;
}

export const workoutController = {
  async getWorkouts(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const list = await DBService.workouts.find({ userId });
      res.json(list);
    } catch (err) {
      res.status(500).json({ error: "Failed to load workout history" });
    }
  },

  async addWorkout(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const { name, category, duration, intensity, caloriesBurned, date, notes } = req.body;

      if (!name || !category || !duration) {
        return res.status(400).json({ error: "Please enter a name, category, and duration" });
      }

      let calBurned = Number(caloriesBurned);
      if (!calBurned) {
        // Evaluate MET
        // Moderate defaults
        let met = 5.0;
        const normCat = category.toLowerCase();
        const normInt = (intensity || "").toLowerCase();

        if (normCat.includes("run")) met = normInt.includes("high") ? 11.0 : 8.0;
        else if (normCat.includes("walk")) met = normInt.includes("high") ? 4.5 : 3.0;
        else if (normCat.includes("cycle") || normCat.includes("bike")) met = normInt.includes("high") ? 10.0 : 6.0;
        else if (normCat.includes("swim")) met = normInt.includes("high") ? 9.0 : 5.8;
        else if (normCat.includes("weight") || normCat.includes("strength") || normCat.includes("lift")) met = normInt.includes("high") ? 7.0 : 3.5;
        else if (normCat.includes("yoga")) met = 2.5;
        else if (normCat.includes("hiit")) met = 8.5;
        else if (normCat.includes("crossfit")) met = 9.0;
        else if (normCat.includes("cardio")) met = 6.5;

        const bodyWeight = req.user?.weight || 70;
        calBurned = Math.round(met * bodyWeight * (Number(duration) / 60));
      }

      const workoutDate = date || new Date().toISOString().split("T")[0];

      const workout = await DBService.workouts.create({
        userId,
        name,
        category,
        duration: Number(duration),
        intensity: intensity || "Medium",
        caloriesBurned: calBurned,
        date: workoutDate,
        notes: notes || ""
      });

      // Update workout streak
      const sObj = await DBService.streaks.findOne({ userId });
      const lastWorkoutDate = sObj?.lastWorkoutDate;
      let workoutStreak = sObj?.workoutStreak || 0;

      if (lastWorkoutDate !== workoutDate) {
        if (isYesterday(lastWorkoutDate, workoutDate)) {
          workoutStreak += 1;
        } else {
          workoutStreak = 1;
        }
      }

      await DBService.streaks.updateOne({ userId }, { lastWorkoutDate: workoutDate, workoutStreak });

      // XP reward
      await awardXP(userId, 50);
      await auditAchievements(userId);

      res.json({ message: "Workout added successfully", workout });
    } catch (err: any) {
      console.error("Add workout fail", err);
      res.status(500).json({ error: "Failed to submit workout log" });
    }
  },

  async updateWorkout(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.userId as string;
      const { name, category, duration, intensity, caloriesBurned, date, notes } = req.body;

      const current = await DBService.workouts.findByIdAndUpdate(id, userId, {
        name,
        category,
        duration: duration ? Number(duration) : undefined,
        intensity,
        caloriesBurned: caloriesBurned !== undefined ? Number(caloriesBurned) : undefined,
        date,
        notes
      });

      if (!current) {
        return res.status(404).json({ error: "Workout log not found or unauthorized" });
      }

      res.json({ message: "Workout updated successfully", workout: current });
    } catch (err) {
      res.status(500).json({ error: "Update workout log failed" });
    }
  },

  async deleteWorkout(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.userId as string;
      const success = await DBService.workouts.deleteOne(id, userId);
      if (!success) {
        return res.status(404).json({ error: "Workout log not found" });
      }
      res.json({ message: "Workout deleted successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete workout log" });
    }
  },

  async calculateCalories(req: AuthenticatedRequest, res: Response) {
    try {
      const { category, duration, intensity } = req.body;
      const weight = req.user?.weight || 70;

      let met = 5.0;
      const normCat = (category || "").toLowerCase();
      const normInt = (intensity || "").toLowerCase();

      if (normCat.includes("run")) met = normInt.includes("high") ? 11.0 : 8.0;
      else if (normCat.includes("walk")) met = normInt.includes("high") ? 4.5 : 3.0;
      else if (normCat.includes("cycle")) met = normInt.includes("high") ? 10.0 : 6.0;
      else if (normCat.includes("swim")) met = normInt.includes("high") ? 9.0 : 5.8;
      else if (normCat.includes("weight") || normCat.includes("strength") || normCat.includes("lift")) met = normInt.includes("high") ? 7.0 : 3.5;
      else if (normCat.includes("yoga")) met = 2.5;
      else if (normCat.includes("hiit")) met = 8.5;
      else if (normCat.includes("crossfit")) met = 9.0;
      else if (normCat.includes("cardio")) met = 6.5;

      const burned = Math.round(met * weight * (Number(duration || 30) / 60));
      res.json({ caloriesBurned: burned, met });
    } catch (err) {
      res.status(500).json({ error: "Failed to estimate calorie consumption" });
    }
  }
};

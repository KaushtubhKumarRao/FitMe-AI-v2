import { Response } from "express";
import { DBService } from "../services/dbService.js";
import { AuthenticatedRequest } from "../middleware/auth.js";

export const adminController = {
  async getAdminStats(req: AuthenticatedRequest, res: Response) {
    try {
      const usersListStr = await DBService.users.find();
      const usersList = usersListStr.map((u: any) => ({
        id: u.id || u._id?.toString(),
        name: u.name,
        email: u.email,
        level: u.level,
        xp: u.xp,
        fitnessGoal: u.fitnessGoal,
        experienceLevel: u.experienceLevel || "Beginner",
        isAdmin: u.isAdmin
      }));

      const workoutsCount = await DBService.workouts.countDocuments();
      const foodsCount = await DBService.foodLogs.countDocuments();
      const customExercisesCount = await DBService.exerciseLibrary.countDocuments();
      const customFoodDbCount = await DBService.foodDatabase.countDocuments();

      res.json({
        usersCount: usersList.length,
        workoutsCount,
        foodsCount,
        customExercisesCount,
        customFoodDbCount,
        usersList
      });
    } catch (err) {
      res.status(500).json({ error: "Failed to assemble system admin audit metrics" });
    }
  },

  async addAdminExercise(req: AuthenticatedRequest, res: Response) {
    try {
      const { name, category, intensity, metValue } = req.body;
      if (!name || !category || metValue === undefined) {
        return res.status(400).json({ error: "Name, category and metValue are required" });
      }

      const cleanEx = {
        id: "ex_admin_" + Math.random().toString(36).substring(2, 9),
        name,
        category,
        intensity: intensity || "Medium",
        metValue: Number(metValue)
      };

      await DBService.exerciseLibrary.create(cleanEx);
      res.json({ message: "Admin seeded exercise successfully", exercise: cleanEx });
    } catch (err) {
      res.status(500).json({ error: "Failed to seed exercise libraries" });
    }
  },

  async addAdminFood(req: AuthenticatedRequest, res: Response) {
    try {
      const { name, calories, protein, fat, carbs } = req.body;
      if (!name || calories === undefined) {
        return res.status(400).json({ error: "Food item name and calories are mandatory" });
      }

      const cleanFood = {
        id: "f_admin_" + Math.random().toString(36).substring(2, 9),
        name,
        calories: Number(calories),
        protein: Number(protein || 0),
        fat: Number(fat || 0),
        carbs: Number(carbs || 0),
        sugar: 0,
        sodium: 0
      };

      await DBService.foodDatabase.create(cleanFood);
      res.json({ message: "Admin seeded master food successfully", food: cleanFood });
    } catch (err) {
      res.status(500).json({ error: "Failed to seed food index bases" });
    }
  }
};

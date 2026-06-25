import { Request, Response } from "express";
import { DBService } from "../services/dbService.js";
import { AuthenticatedRequest } from "../middleware/auth.js";
import { USDAService } from "../services/usdaService.js";
const usdaService = USDAService as any;
import { awardXP, auditAchievements } from "./dashboardController.js";

function isYesterday(lastDateStr?: string, todayDateStr?: string) {
  if (!lastDateStr || !todayDateStr) return false;
  const last = new Date(lastDateStr);
  const today = new Date(todayDateStr);
  const diffTime = Math.abs(today.getTime() - last.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= 1;
}

export const nutritionController = {
  async getNutritionLogs(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const list = await DBService.foodLogs.find({ userId });
      res.json(list);
    } catch (err) {
      res.status(500).json({ error: "Failed to load nutrition logs" });
    }
  },

  async searchFoods(req: Request, res: Response) {
    try {
      const { query } = req.query;
      const qStr = String(query || "").trim();

      if (!qStr) {
        return res.json([]);
      }

      // 1. Search local pre-cooked database items
      const localResults = await DBService.foodDatabase.find(qStr);

      // 2. Fetch from USDA API if configured
      let usdaResults: any[] = [];
      if (usdaService.isUsdaReady) {
        usdaResults = await usdaService.lookupFood(qStr);
      }

      // Merge results, removing exact duplicates by name
      const mergedMap = new Map();
      localResults.forEach((f: any) => mergedMap.set(f.name.toLowerCase(), f));
      usdaResults.forEach((f: any) => mergedMap.set(f.name.toLowerCase(), f));

      const results = Array.from(mergedMap.values());
      res.json(results.slice(0, 15));
    } catch (err) {
      console.error("Food search endpoint failed", err);
      // Failover safely to local database only
      try {
        const fallback = await DBService.foodDatabase.find(String(req.query.query || ""));
        res.json(fallback.slice(0, 15));
      } catch (inner) {
        res.status(500).json({ error: "Failed to search food databases" });
      }
    }
  },

  async logFood(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const { category, foodName, calories, protein, fat, carbs, fiber, sugar, sodium, date } = req.body;

      if (!category || !foodName || calories === undefined) {
        return res.status(400).json({ error: "Category, foodName and calories are required" });
      }

      const logDate = date || new Date().toISOString().split("T")[0];

      const log = await DBService.foodLogs.create({
        userId,
        category,
        foodName,
        calories: Number(calories),
        protein: Number(protein || 0),
        fat: Number(fat || 0),
        carbs: Number(carbs || 0),
        fiber: Number(fiber || 0),
        sugar: Number(sugar || 0),
        sodium: Number(sodium || 0),
        date: logDate
      });

      // Update nutrition tracker streaks
      const sObj = await DBService.streaks.findOne({ userId });
      const lastNutritionDate = sObj?.lastNutritionDate;
      let nutritionStreak = sObj?.nutritionStreak || 0;

      if (lastNutritionDate !== logDate) {
        if (isYesterday(lastNutritionDate, logDate)) {
          nutritionStreak += 1;
        } else {
          nutritionStreak = 1;
        }
      }

      await DBService.streaks.updateOne({ userId }, { lastNutritionDate: logDate, nutritionStreak });

      // XP Reward
      await awardXP(userId, 30);
      await auditAchievements(userId);

      res.json({ message: "Food logged successfully", log });
    } catch (err) {
      res.status(500).json({ error: "Failed to save food log entry" });
    }
  },

  async updateFoodLog(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.userId as string;
      const { category, foodName, calories, protein, fat, carbs, fiber, sugar, sodium, date } = req.body;

      const log = await DBService.foodLogs.findByIdAndUpdate(id, userId, {
        category,
        foodName,
        calories: calories !== undefined ? Number(calories) : undefined,
        protein: protein !== undefined ? Number(protein) : undefined,
        fat: fat !== undefined ? Number(fat) : undefined,
        carbs: carbs !== undefined ? Number(carbs) : undefined,
        fiber: fiber !== undefined ? Number(fiber) : undefined,
        sugar: sugar !== undefined ? Number(sugar) : undefined,
        sodium: sodium !== undefined ? Number(sodium) : undefined,
        date
      });

      if (!log) {
        return res.status(404).json({ error: "Food log not found or unauthorized" });
      }

      res.json({ message: "Food log updated successfully", log });
    } catch (err) {
      res.status(500).json({ error: "Failed to update food log entry" });
    }
  },

  async deleteFoodLog(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.userId as string;
      const success = await DBService.foodLogs.deleteOne(id, userId);
      if (!success) {
        return res.status(404).json({ error: "Food log not found or unauthorized" });
      }
      res.json({ message: "Food log deleted successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete food log entry" });
    }
  }
};

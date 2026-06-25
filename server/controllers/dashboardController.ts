import { Response } from "express";
import { DBService } from "../services/dbService.js";
import { AuthenticatedRequest } from "../middleware/auth.js";

const DEFAULT_ACHIEVEMENTS_PRESET = [
  { id: "ach_first_workout", name: "First Step Taken", description: "Log your first workout session", xpReward: 100, badgeIcon: "Activity" },
  { id: "ach_workout_streak_7", name: "Consistent Warrior", description: "Achieve a 7-day workout streak", xpReward: 500, badgeIcon: "Flame" },
  { id: "ach_10_workouts", name: "Dedicated Athlete", description: "Complete 10 total logged workouts", xpReward: 1000, badgeIcon: "Award" },
  { id: "ach_nutrition_logged", name: "Mindful Eater", description: "Log meals for a whole day worth of metrics", xpReward: 200, badgeIcon: "Apple" },
  { id: "ach_photo_upload", name: "Visual Growth", description: "Log your before/after progress photo", xpReward: 300, badgeIcon: "Camera" },
  { id: "ach_bmi_normal", name: "Balanced Health", description: "Log measurements showing a Healthy BMI status", xpReward: 400, badgeIcon: "Heart" },
];

export async function awardXP(userId: string, amount: number) {
  const user = await DBService.users.findOne({ id: userId });
  if (!user) return { added: 0, levelUp: false, newLevel: 1, totalXP: 0 };

  const oldLevel = user.level || 1;
  const currentXP = (user.xp || 0) + amount;
  const newLevel = Math.floor(Math.sqrt(currentXP / 150)) + 1;
  let levelUp = false;

  const updateData: any = { xp: currentXP };
  if (newLevel > oldLevel) {
    updateData.level = newLevel;
    levelUp = true;
  }

  await DBService.users.findByIdAndUpdate(user.id || user._id, updateData);
  return { added: amount, levelUp, newLevel, totalXP: currentXP };
}

export async function auditAchievements(userId: string) {
  const user = await DBService.users.findOne({ id: userId });
  if (!user) return;

  const workouts = await DBService.workouts.find({ userId });
  const foodLogs = await DBService.foodLogs.find({ userId });
  const photos = await DBService.progressPhotos.find({ userId });
  const streaksObj = await DBService.streaks.findOne({ userId });

  const workoutsCount = workouts.length;
  const mealsCount = foodLogs.length;
  const photosCount = photos.length;
  const workoutStreak = streaksObj?.workoutStreak || 0;

  const unlocked = [...(user.achievementsUnlocked || [])];

  const checkUnlock = async (id: string, xpReward: number) => {
    if (unlocked.includes(id)) return false;
    unlocked.push(id);
    await awardXP(userId, xpReward);
    return true;
  };

  let updated = false;

  if (workoutsCount >= 1) {
    if (await checkUnlock("ach_first_workout", 100)) updated = true;
  }
  if (workoutsCount >= 10) {
    if (await checkUnlock("ach_10_workouts", 1000)) updated = true;
  }
  if (mealsCount >= 5) {
    if (await checkUnlock("ach_nutrition_logged", 200)) updated = true;
  }
  if (photosCount >= 1) {
    if (await checkUnlock("ach_photo_upload", 300)) updated = true;
  }
  if (workoutStreak >= 7) {
    if (await checkUnlock("ach_workout_streak_7", 500)) updated = true;
  }
  if (user.bmi && user.bmi >= 18.5 && user.bmi <= 24.9) {
    if (await checkUnlock("ach_bmi_normal", 400)) updated = true;
  }

  if (updated) {
    await DBService.users.findByIdAndUpdate(user.id || user._id, { achievementsUnlocked: unlocked });
  }
}

export const dashboardController = {
  async getDashboard(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const user = req.user;
      const todayStr = new Date().toISOString().split("T")[0];

      // Gather daily logs
      const workouts = await DBService.workouts.find({ userId });
      const todayWorkouts = workouts.filter((w: any) => w.date === todayStr);
      const caloriesBurnedToday = todayWorkouts.reduce((sum: number, w: any) => sum + (w.caloriesBurned || 0), 0);

      const foodLogs = await DBService.foodLogs.find({ userId });
      const todayFoods = foodLogs.filter((f: any) => f.date === todayStr);
      const caloriesConsumedToday = todayFoods.reduce((sum: number, f: any) => sum + (f.calories || 0), 0);
      const proteinToday = todayFoods.reduce((sum: number, f: any) => sum + (f.protein || 0), 0);
      const carbsToday = todayFoods.reduce((sum: number, f: any) => sum + (f.carbs || 0), 0);
      const fatsToday = todayFoods.reduce((sum: number, f: any) => sum + (f.fat || 0), 0);

      // Streaks mapping
      let s = await DBService.streaks.findOne({ userId });
      if (!s) {
        s = await DBService.streaks.updateOne({ userId }, {
          workoutStreak: 0,
          nutritionStreak: 0,
          weightTrackerStreak: 0
        });
      }

      // Achievement audit
      await auditAchievements(userId);
      const refreshedUser = await DBService.users.findOne({ id: userId });

      const badges = (refreshedUser.achievementsUnlocked || []).map((id: string) => {
        return DEFAULT_ACHIEVEMENTS_PRESET.find(a => a.id === id) || {
          id,
          name: "Accomplished",
          description: "Earned milestone achievement",
          badgeIcon: "Award"
        };
      });

      res.json({
        metrics: {
          caloriesBurnedToday,
          caloriesConsumedToday,
          proteinToday,
          carbsToday,
          fatsToday,
          waterToday: refreshedUser.todayWater || 0,
          targetCalories: refreshedUser.tdee || 2200,
          targetProtein: Math.round((refreshedUser.weight || 70) * 2), // 2g per kg
          targetWater: 2500,
          weight: refreshedUser.weight,
          xp: refreshedUser.xp || 0,
          level: refreshedUser.level || 1,
          achievementsUnlocked: refreshedUser.achievementsUnlocked || []
        },
        streaks: s,
        badges
      });
    } catch (err: any) {
      console.error("Dashboard controller retrieval failure", err);
      res.status(500).json({ error: "Failed to assemble dashboard statistics" });
    }
  },

  async updateWater(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const { amount } = req.body; // in ml
      if (amount === undefined) {
        return res.status(400).json({ error: "Water amount required" });
      }

      const user = await DBService.users.findOne({ id: userId });
      let todayWater = (user.todayWater || 0) + Number(amount);
      if (todayWater < 0) todayWater = 0;

      await DBService.users.findByIdAndUpdate(user.id || user._id, { todayWater });
      await awardXP(userId, 5);

      // Daily streak check for hydration
      const todayStr = new Date().toISOString().split("T")[0];
      const s = await DBService.streaks.findOne({ userId });
      const lastHydrateDate = s?.lastNutritionDate;
      let nutritionStreak = s?.nutritionStreak || 0;

      const isYesterday = (lastDateStr?: string) => {
        if (!lastDateStr) return false;
        const last = new Date(lastDateStr);
        const today = new Date(todayStr);
        const diff = Math.abs(today.getTime() - last.getTime());
        return Math.ceil(diff / (1000 * 60 * 60 * 24)) <= 1;
      };

      if (lastHydrateDate !== todayStr) {
        if (isYesterday(lastHydrateDate)) {
          nutritionStreak += 1;
        } else {
          nutritionStreak = 1;
        }
      }

      await DBService.streaks.updateOne({ userId }, { lastNutritionDate: todayStr, nutritionStreak });

      res.json({ message: "Water logged successfully", todayWater });
    } catch (err: any) {
      console.error("Hydration update failure", err);
      res.status(500).json({ error: "Failed to update daily hydration metrics" });
    }
  }
};

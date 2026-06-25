import { Response } from "express";
import { DBService } from "../services/dbService.js";
import { AuthenticatedRequest } from "../middleware/auth.js";
import { CloudinaryService } from "../services/cloudinaryService.js";
import { CalculatorService } from "../services/calculatorService.js";
const cloudinaryService = CloudinaryService as any;
const calculatorService = CalculatorService as any;
import { awardXP, auditAchievements } from "./dashboardController.js";

export const progressController = {
  // 1. MEASUREMENTS TIMELINE API
  async getMeasurements(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const list = await DBService.bodyMeasurements.find({ userId });
      res.json(list);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch body measurements logs" });
    }
  },

  async addMeasurement(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const { date, weight, chest, waist, hips, biceps, thighs } = req.body;

      if (!weight) {
        return res.status(400).json({ error: "Weight is required" });
      }

      const logDate = date || new Date().toISOString().split("T")[0];

      const log = await DBService.bodyMeasurements.create({
        userId,
        date: logDate,
        weight: Number(weight),
        chest: chest ? Number(chest) : undefined,
        waist: waist ? Number(waist) : undefined,
        hips: hips ? Number(hips) : undefined,
        biceps: biceps ? Number(biceps) : undefined,
        thighs: thighs ? Number(thighs) : undefined
      });

      // Synchronize weight into the active user's document
      const parsedWeight = Number(weight);
      const user = await DBService.users.findOne({ id: userId });
      if (user) {
        const metrics = calculatorService.calculateAll(
          parsedWeight,
          user.height,
          user.age,
          user.gender,
          user.activityLevel
        );

        await DBService.users.findByIdAndUpdate(user.id || user._id, {
          weight: parsedWeight,
          bmi: metrics.bmi,
          bmr: metrics.bmr,
          tdee: metrics.tdee
        });
      }

      // Track streak updates for logs
      const streaksObj = await DBService.streaks.findOne({ userId });
      const lastWeightDate = streaksObj?.lastWeightDate;
      let weightTrackerStreak = streaksObj?.weightTrackerStreak || 0;

      const isYesterday = (lastDateStr?: string) => {
        if (!lastDateStr) return false;
        const last = new Date(lastDateStr);
        const today = new Date(logDate);
        const diff = Math.abs(today.getTime() - last.getTime());
        return Math.ceil(diff / (1000 * 60 * 60 * 24)) <= 1;
      };

      if (lastWeightDate !== logDate) {
        if (isYesterday(lastWeightDate)) {
          weightTrackerStreak += 1;
        } else {
          weightTrackerStreak = 1;
        }
      }

      await DBService.streaks.updateOne({ userId }, { lastWeightDate: logDate, weightTrackerStreak });

      // XP Reward
      await awardXP(userId, 40);
      await auditAchievements(userId);

      res.json({ message: "Measurements logged successfully", log });
    } catch (err) {
      res.status(500).json({ error: "Failed to record measurements" });
    }
  },

  async deleteMeasurement(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.userId as string;
      const success = await DBService.bodyMeasurements.deleteOne(id, userId);
      if (!success) {
        return res.status(404).json({ error: "Record not found or unauthorized" });
      }
      res.json({ message: "Measurement record deleted successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete measurements record" });
    }
  },

  // 2. PROGRESS PHOTOS GALLERY API
  async getPhotos(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const photos = await DBService.progressPhotos.find({ userId });
      res.json(photos);
    } catch (err) {
      res.status(500).json({ error: "Failed to retrieve photos gallery" });
    }
  },

  async uploadPhoto(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const { type, url, notes, date } = req.body;

      if (!url || !type) {
        return res.status(400).json({ error: "Please provide a valid image data string/URL and type (before/after)" });
      }

      // Upload raw image/base64 to Cloudinary service in full production mode!
      let secureUrl = url;
      if (url.startsWith("data:image/") || url.length > 500) {
        secureUrl = await cloudinaryService.uploadPhoto(url);
      }

      const photoLog = await DBService.progressPhotos.create({
        userId,
        type, // 'before' | 'after'
        url: secureUrl,
        notes: notes || "",
        date: date || new Date().toISOString().split("T")[0]
      });

      // XP reward
      await awardXP(userId, 100);
      await auditAchievements(userId);

      res.json({ message: "Progress photo logged successfully", photo: photoLog });
    } catch (err: any) {
      console.error("Progress photo save failure", err);
      res.status(500).json({ error: "Failed to upload or store progress gallery item" });
    }
  },

  async deletePhoto(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.userId as string;
      const success = await DBService.progressPhotos.deleteOne(id, userId);
      if (!success) {
        return res.status(404).json({ error: "Photo not found or unauthorized" });
      }
      res.json({ message: "Photo deleted successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete photo from storage" });
    }
  }
};

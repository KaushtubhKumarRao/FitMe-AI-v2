// import express, { Response } from "express";
// import { AuthController } from "../controllers/authController";
// import { AIController } from "../controllers/aiController";
// import { authMiddleware, AuthenticatedRequest } from "../middleware/auth";
// import { DBService } from "../services/dbService";
// import { USDAService } from "../services/usdaService";
// import { CloudinaryService } from "../services/cloudinaryService";
// import { CalculatorService } from "../services/calculatorService";

// const router = express.Router();

// // 1. PUBLIC AUTHENTICATION ENDPOINTS
// router.post("/auth/signup", AuthController.signup);
// router.post("/auth/login", AuthController.login);

// // 2. SECURE AUTHENTICATION ENDPOINTS
// router.get("/auth/profile", authMiddleware as any, AuthController.getProfile as any);
// router.put("/auth/profile", authMiddleware as any, AuthController.updateProfile as any);

// // 3. SECURE WORKOUT LOGS ENDPOINTS
// router.get("/workouts", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const workouts = await DBService.workouts.find({ userId: req.user!.id });
//     return res.status(200).json(workouts);
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to fetch workout logs." });
//   }
// });

// router.post("/workouts", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   const { title, date, exercises, totalDuration, totalCaloriesBurned } = req.body;

//   if (!title || !date) {
//     return res.status(400).json({ error: "Workout title and logging date are mandatory fields." });
//   }

//   try {
//     const userId = req.user!.id;
//     const userProfile = await DBService.users.findOne({ id: userId }) || { weight: 70 };

//     let computedDuration = totalDuration || 0;
//     let computedCalories = totalCaloriesBurned || 0;

//     const validatedExercises = (exercises || []).map((ex: any) => {
//       let burn = ex.caloriesBurned || 0;
//       if (!burn && ex.durationMinutes) {
//         // Find default metValue
//         const met = ex.metValue || 5.0; // standard fallback MET
//         burn = CalculatorService.estimateExerciseBurn(userProfile.weight, met, ex.durationMinutes);
//       }
//       if (!computedDuration) computedDuration += ex.durationMinutes || 0;
//       if (!totalCaloriesBurned) computedCalories += burn;

//       return {
//         name: ex.name,
//         sets: Number(ex.sets) || 0,
//         reps: Number(ex.reps) || 0,
//         weight: Number(ex.weight) || 0,
//         durationMinutes: Number(ex.durationMinutes) || 0,
//         caloriesBurned: burn
//       };
//     });

//     const newWorkout = await DBService.workouts.create({
//       userId,
//       title,
//       date,
//       exercises: validatedExercises,
//       totalDuration: computedDuration || 30,
//       totalCaloriesBurned: computedCalories || 150
//     });

//     // Update streak for workouts on this day
//     const streakInfo = await DBService.streaks.findOne({ userId }) || { workoutStreak: 0 };
//     const todayStr = new Date().toISOString().split("T")[0];
//     if (streakInfo.lastWorkoutDate !== date) {
//       let nextStreak = (streakInfo.workoutStreak || 0) + 1;
//       // Simple reset check if user missed multiple days (in a real app, logic would calculate day difference, let's keep it simple and adding-up)
//       await DBService.streaks.updateOne({ userId }, {
//         workoutStreak: nextStreak,
//         lastWorkoutDate: date
//       });
//     }

//     return res.status(201).json(newWorkout);
//   } catch (err) {
//     console.error("Failed to secure workout log", err);
//     return res.status(500).json({ error: "Failed to create workout log." });
//   }
// });

// router.put("/workouts/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const updated = await DBService.workouts.findByIdAndUpdate(req.params.id, req.user!.id, req.body);
//     if (!updated) return res.status(404).json({ error: "Workout log not found." });
//     return res.status(200).json(updated);
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to update workout log." });
//   }
// });

// router.delete("/workouts/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const ok = await DBService.workouts.deleteOne(req.params.id, req.user!.id);
//     if (!ok) return res.status(404).json({ error: "Workout log not found." });
//     return res.status(200).json({ success: true, message: "Workout successfully deleted." });
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to delete workout log." });
//   }
// });

// // 4. SECURE AI WORKOUT PLANS ENDPOINTS
// router.get("/workout-plans", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const plans = await DBService.workoutPlans.find({ userId: req.user!.id });
//     return res.status(200).json(plans);
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to query workout plans." });
//   }
// });

// router.post("/workout-plans/generate", authMiddleware as any, AIController.generateWorkoutPlan as any);

// router.delete("/workout-plans/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const ok = await DBService.workoutPlans.deleteOne(req.params.id, req.user!.id);
//     if (!ok) return res.status(404).json({ error: "Plan not found." });
//     return res.status(200).json({ success: true, message: "Plan successfully removed." });
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to remove plan." });
//   }
// });

// // 5. SECURE FOOD LOG Diary ENDPOINTS
// router.get("/food-logs", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const logs = await DBService.foodLogs.find({ userId: req.user!.id });
//     return res.status(200).json(logs);
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to load food log gallery." });
//   }
// });

// router.post("/food-logs", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   const { mealType, date, foods } = req.body;

//   if (!mealType || !date || !foods || foods.length === 0) {
//     return res.status(400).json({ error: "Meal types, dates, and at least one logged food required." });
//   }

//   try {
//     const userId = req.user!.id;
//     let computedCalories = 0;
//     let computedProtein = 0;
//     let computedCarbs = 0;
//     let computedFat = 0;

//     const validatedFoods = foods.map((f: any) => {
//       const servings = Number(f.servings) || 1;
//       computedCalories += (f.calories || 0) * servings;
//       computedProtein += (f.protein || 0) * servings;
//       computedCarbs += (f.carbs || 0) * servings;
//       computedFat += (f.fat || 0) * servings;

//       return {
//         name: f.name,
//         calories: Number(f.calories) || 0,
//         protein: Number(f.protein) || 0,
//         carbs: Number(f.carbs) || 0,
//         fat: Number(f.fat) || 0,
//         servings: servings
//       };
//     });

//     const newFoodLog = await DBService.foodLogs.create({
//       userId,
//       mealType,
//       date,
//       foods: validatedFoods,
//       totalCalories: Math.round(computedCalories),
//       totalProtein: Math.round(computedProtein),
//       totalCarbs: Math.round(computedCarbs),
//       totalFat: Math.round(computedFat)
//     });

//     // Increment nutrition tracker streak
//     const streakInfo = await DBService.streaks.findOne({ userId }) || { nutritionStreak: 0 };
//     if (streakInfo.lastNutritionDate !== date) {
//       let nextStreak = (streakInfo.nutritionStreak || 0) + 1;
//       await DBService.streaks.updateOne({ userId }, {
//         nutritionStreak: nextStreak,
//         lastNutritionDate: date
//       });
//     }

//     return res.status(201).json(newFoodLog);
//   } catch (err) {
//     console.error("Failed to upload food log", err);
//     return res.status(500).json({ error: "Failed to log food details." });
//   }
// });

// router.delete("/food-logs/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const ok = await DBService.foodLogs.deleteOne(req.params.id, req.user!.id);
//     if (!ok) return res.status(404).json({ error: "Log directory not found." });
//     return res.status(200).json({ success: true, message: "Logged food item removed successfully." });
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to remove food logging entry." });
//   }
// });

// // 6. SECURE DIET MEAL PLANS ENDPOINTS
// router.get("/meal-plans", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const plan = await DBService.mealPlans.find({ userId: req.user!.id });
//     return res.status(200).json(plan);
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to load nutrition plans." });
//   }
// });

// router.post("/meal-plans/generate", authMiddleware as any, AIController.generateMealPlan as any);

// router.delete("/meal-plans/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const ok = await DBService.mealPlans.deleteOne(req.params.id, req.user!.id);
//     if (!ok) return res.status(404).json({ error: "Nutrition plan not found." });
//     return res.status(200).json({ success: true, message: "Meal plan successfully removed." });
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to delete meal plan." });
//   }
// });

// // 7. SECURE PROGRESS PHOTO GALLERY ENDPOINTS
// router.get("/progress-photos", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const photos = await DBService.progressPhotos.find({ userId: req.user!.id });
//     return res.status(200).json(photos);
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to fetch gallery." });
//   }
// });

// router.post("/progress-photos", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   const { imageBase64, caption, weight, date } = req.body;

//   if (!imageBase64 || !date) {
//     return res.status(400).json({ error: "Full image details and date parameter are required." });
//   }

//   try {
//     const userId = req.user!.id;
//     // Call Cloudinary integration wrapper
//     const imageUrl = await CloudinaryService.uploadImage(imageBase64);

//     const newPhoto = await DBService.progressPhotos.create({
//       userId,
//       imageUrl,
//       caption: caption || "",
//       weight: Number(weight) || 0,
//       date
//     });

//     return res.status(201).json(newPhoto);
//   } catch (err) {
//     console.error("Gallery upload error", err);
//     return res.status(500).json({ error: "Failed to upload progress photos." });
//   }
// });

// router.delete("/progress-photos/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const ok = await DBService.progressPhotos.deleteOne(req.params.id, req.user!.id);
//     if (!ok) return res.status(404).json({ error: "Progress photo not found." });
//     return res.status(200).json({ success: true, message: "Photo successfully removed from gallery." });
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to delete photo from logs." });
//   }
// });

// // 8. SECURE BODY MEASUREMENTS ENDPOINTS
// router.get("/measurements", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   try {
//     const m = await DBService.bodyMeasurements.find({ userId: req.user!.id });
//     return res.status(200).json(m);
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to get metric history." });
//   }
// });

// router.post("/measurements", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   const { date, weight, bodyFatPercent, chest, arms, waist, hips, thighs } = req.body;

//   if (!date) {
//     return res.status(400).json({ error: "Date parameter is required to track measurements." });
//   }

//   try {
//     const userId = req.user!.id;
//     const updateData = {
//       weight: Number(weight) || 0,
//       bodyFatPercent: Number(bodyFatPercent) || 0,
//       chest: Number(chest) || 0,
//       arms: Number(arms) || 0,
//       waist: Number(waist) || 0,
//       hips: Number(hips) || 0,
//       thighs: Number(thighs) || 0
//     };

//     const bm = await DBService.bodyMeasurements.findOneAndUpdate({ userId, date }, updateData);

//     // If a new weight logs today, boost the metrics tracking streak
//     if (weight) {
//       const streakInfo = await DBService.streaks.findOne({ userId }) || { weightTrackerStreak: 0 };
//       if (streakInfo.lastWeightDate !== date) {
//         await DBService.streaks.updateOne({ userId }, {
//           weightTrackerStreak: (streakInfo.weightTrackerStreak || 0) + 1,
//           lastWeightDate: date
//         });
//       }

//       // Sync active body weight to user profile document as well
//       await DBService.users.findByIdAndUpdate(userId, { weight: Number(weight) });
//     }

//     return res.status(201).json(bm);
//   } catch (err) {
//     console.error("Metric syncing failure", err);
//     return res.status(500).json({ error: "Failed to save measurement values." });
//   }
// });

// // 9. SECURE ENCRYPTED USDA SEARCH DIRECTORY
// router.get("/usda/search", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
//   const query = String(req.query.q || "").trim();
//   if (!query) {
//     return res.status(400).json({ error: "Query query parameter cannot be empty." });
//   }

//   try {
//     const results = await USDAService.searchFoods(query);
//     return res.status(200).json(results);
//   } catch (err) {
//     return res.status(500).json({ error: "Food search failed." });
//   }
// });

// export default router;

// ------new code 

import express, { Response } from "express";
import { GoogleGenAI } from "@google/genai";
import jwt from "jsonwebtoken";
import { AuthController } from "../controllers/authController";
import { AIController } from "../controllers/aiController";
import { authMiddleware, AuthenticatedRequest, requireAdmin } from "../middleware/auth";
import { adminController } from "../controllers/adminController";
import { DBService } from "../services/dbService";
import { USDAService } from "../services/usdaService";
import { CloudinaryService } from "../services/cloudinaryService";
import { CalculatorService } from "../services/calculatorService";

// if (!process.env.JWT_SECRET) {
//   throw new Error("JWT_SECRET environment variable is required");
// }
// const JWT_SECRET = process.env.JWT_SECRET;

// Above replacemnet 
const JWT_SECRET = process.env.JWT_SECRET as string;

const router = express.Router();

// 1. PUBLIC AUTHENTICATION ENDPOINTS
router.post("/auth/signup", AuthController.signup);
router.post("/auth/login", AuthController.login);
router.post("/auth/forgot-password", AuthController.forgotPassword as any);
router.post("/auth/reset-password", AuthController.resetPassword as any);

// 2. SECURE AUTHENTICATION ENDPOINTS
router.get("/auth/profile", authMiddleware as any, AuthController.getProfile as any);
router.put("/auth/profile", authMiddleware as any, AuthController.updateProfile as any);
router.put("/profile", authMiddleware as any, AuthController.updateProfile as any);
router.post("/auth/change-password", authMiddleware as any, AuthController.changePassword as any);
router.post("/auth/delete-account", authMiddleware as any, AuthController.deleteAccount as any);

// 3. SECURE WORKOUT LOGS ENDPOINTS
router.get("/workouts", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const workouts = await DBService.workouts.find({ userId: req.user!.id });
    return res.status(200).json(workouts);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch workout logs." });
  }
});

router.post("/workouts", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  const { title, date, exercises, totalDuration, totalCaloriesBurned } = req.body;

  if (!title || !date) {
    return res.status(400).json({ error: "Workout title and logging date are mandatory fields." });
  }

  try {
    const userId = req.user!.id;
    const userProfile = (await DBService.users.findOne({ id: userId })) || { weight: 70 };

    let computedDuration = 0;
    let computedCalories = 0;

    const validatedExercises = (exercises || []).map((ex: any) => {
      const sets = Number(ex.sets) || 0;
      const reps = Number(ex.reps) || 0;
      const weight = Number(ex.weight) || 0;
      const durationMinutes = Number(ex.durationMinutes) || 0;

      const calcResult = CalculatorService.calculateScientificCalories(
        userProfile.weight || 70,
        ex.name,
        durationMinutes,
        sets,
        reps,
        weight
      );

      console.log(`[AUDIT LOG] exerciseName: "${ex.name}", sets: ${sets}, reps: ${reps}, weight: ${weight}, volume: ${calcResult.volume}, metUsed: ${calcResult.metUsed}, baseCalories: ${calcResult.baseCalories}, intensityMultiplier: ${calcResult.intensityMultiplier.toFixed(4)}, finalCalories: ${calcResult.finalCalories}`);

      console.log("[WORKOUT CALCULATION]", {
        profileWeightUsed: userProfile.weight || 70,
        exerciseName: ex.name,
        caloriesBurned: calcResult.finalCalories
      });

      computedDuration += durationMinutes;
      computedCalories += calcResult.finalCalories;

      return {
        name: ex.name,
        sets,
        reps,
        weight,
        durationMinutes,
        caloriesBurned: calcResult.finalCalories
      };
    });

    const newWorkout = await DBService.workouts.create({
      userId,
      title,
      date,
      exercises: validatedExercises,
      totalDuration: Number(totalDuration) || computedDuration || 30,
      totalCaloriesBurned: Number(totalCaloriesBurned) || computedCalories || 150
    });

    const streakInfo = (await DBService.streaks.findOne({ userId })) || { workoutStreak: 0 };
    if (streakInfo.lastWorkoutDate !== date) {
      let nextStreak = (streakInfo.workoutStreak || 0) + 1;
      await DBService.streaks.updateOne(
        { userId },
        { workoutStreak: nextStreak, lastWorkoutDate: date }
      );
    }

    return res.status(201).json(newWorkout);
  } catch (err) {
    console.error("Failed to secure workout log", err);
    return res.status(500).json({ error: "Failed to create workout log." });
  }
});

router.put("/workouts/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userProfile = (await DBService.users.findOne({ id: userId })) || { weight: 70 };
    const { title, date, exercises, totalDuration, totalCaloriesBurned } = req.body;

    let updateData = { ...req.body };

    if (exercises && Array.isArray(exercises)) {
      let computedDuration = 0;
      let computedCalories = 0;

      const validatedExercises = exercises.map((ex: any) => {
        const sets = Number(ex.sets) || 0;
        const reps = Number(ex.reps) || 0;
        const weight = Number(ex.weight) || 0;
        const durationMinutes = Number(ex.durationMinutes) || 0;

        const calcResult = CalculatorService.calculateScientificCalories(
          userProfile.weight || 70,
          ex.name,
          durationMinutes,
          sets,
          reps,
          weight
        );

        console.log(`[AUDIT LOG] [PUT] exerciseName: "${ex.name}", sets: ${sets}, reps: ${reps}, weight: ${weight}, volume: ${calcResult.volume}, metUsed: ${calcResult.metUsed}, baseCalories: ${calcResult.baseCalories}, intensityMultiplier: ${calcResult.intensityMultiplier.toFixed(4)}, finalCalories: ${calcResult.finalCalories}`);

        console.log("[WORKOUT CALCULATION]", {
          profileWeightUsed: userProfile.weight || 70,
          exerciseName: ex.name,
          caloriesBurned: calcResult.finalCalories
        });

        computedDuration += durationMinutes;
        computedCalories += calcResult.finalCalories;

        return {
          name: ex.name,
          sets,
          reps,
          weight,
          durationMinutes,
          caloriesBurned: calcResult.finalCalories
        };
      });

      updateData.exercises = validatedExercises;
      updateData.totalDuration = Number(totalDuration) || computedDuration;
      updateData.totalCaloriesBurned = Number(totalCaloriesBurned) || computedCalories;
    }

    const updated = await DBService.workouts.findByIdAndUpdate(req.params.id, userId, updateData);
    if (!updated) return res.status(404).json({ error: "Workout log not found." });
    return res.status(200).json(updated);
  } catch (err) {
    console.error("Failed to update workout log", err);
    return res.status(500).json({ error: "Failed to update workout log." });
  }
});

// 3b. NEW ESTIMATE WORKOUT LOG ESTIMATION ENDPOINT
router.post("/workout/estimate", async (req: any, res: Response) => {
  try {
    let bodyWeight = Number(req.body.bodyWeight) || 76; // specified default
    
    // Optional details extraction via JWT if provided in headers
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        if (decoded && decoded.id) {
          const userProfile = await DBService.users.findOne({ id: decoded.id });
          if (userProfile && userProfile.weight) {
            bodyWeight = userProfile.weight;
          }
        }
      } catch (err) {
        console.log("[ESTIMATE ROUTE] Optional JWT token parse bypassed or expired, using defaults.");
      }
    }

    const { exercises } = req.body;
    if (!exercises || !Array.isArray(exercises)) {
      return res.status(400).json({ error: "An exercises array is required in the body." });
    }

    // 1. Calculate Scientific Estimates
    let scientificCalories = 0;
    let totalDuration = 0;

    const scientificExercises = exercises.map((ex: any) => {
      const sets = Number(ex.sets) || 0;
      const reps = Number(ex.reps) || 0;
      const weight = Number(ex.weight) || 0;
      const durationMinutes = Number(ex.durationMinutes) || 0;

      const calcResult = CalculatorService.calculateScientificCalories(
        bodyWeight,
        ex.name,
        durationMinutes,
        sets,
        reps,
        weight
      );

      console.log(`[AUDIT LOG] [ESTIMATE] exerciseName: "${ex.name}", sets: ${sets}, reps: ${reps}, weight: ${weight}, volume: ${calcResult.volume}, metUsed: ${calcResult.metUsed}, baseCalories: ${calcResult.baseCalories}, intensityMultiplier: ${calcResult.intensityMultiplier.toFixed(4)}, finalCalories: ${calcResult.finalCalories}`);

      console.log("[WORKOUT CALCULATION]", {
        profileWeightUsed: bodyWeight,
        exerciseName: ex.name,
        caloriesBurned: calcResult.finalCalories
      });

      scientificCalories += calcResult.finalCalories;
      totalDuration += durationMinutes;

      return {
        name: ex.name,
        sets,
        reps,
        weight,
        durationMinutes,
        volume: calcResult.volume,
        metUsed: calcResult.metUsed,
        baseCalories: calcResult.baseCalories,
        intensityMultiplier: calcResult.intensityMultiplier,
        finalCalories: calcResult.finalCalories
      };
    });

    const scientificResult = {
      exercises: scientificExercises,
      totalDuration,
      totalCaloriesBurned: scientificCalories
    };

    // 2. Query Gemini if configured correctly
    const apiKey = process.env.GEMINI_API_KEY;
    const hasGemini = apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "" && !apiKey.startsWith("your-");

    if (hasGemini) {
      try {
        console.log("[ESTIMATE ROUTE] Gemini configuration detected. Querying Model gemini-3.5-flash...");
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build"
            }
          }
        });

        const prompt = `You are an elite exercise scientist and professional strength & conditioning coach.
Analyze the following workout log for a person who weighs ${bodyWeight} kg:

${JSON.stringify(exercises, null, 2)}

Provide your expert estimate of the active calories burned for each exercise and the overall total workout calories burned.
Take into performance variables like names, reps, sets, custom lifting weights, and cumulative training load volumes.

Respond STRICTLY with a minified, valid JSON object that exactly conforms to this schema:
{
  "exercises": [
    {
      "name": "string (the exact name of the exercise)",
      "estimatedCalories": number
    }
  ],
  "totalCaloriesBurned": number,
  "explanation": "string (a brief 1-2 sentence coach insight about this split)"
}

Do NOT output any other text or wrapping delimiters except the raw valid JSON.`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            systemInstruction: "You are a professional medical physiologist and Olympic strength developer."
          }
        });

        const rawText = response.text || "";
        let cleanText = rawText.trim();
        if (cleanText.includes("```")) {
          cleanText = cleanText.replace(/```json/gi, "").replace(/```/g, "").trim();
        }

        const parsedAI = JSON.parse(cleanText);

        return res.status(200).json({
          scientific: scientificResult,
          ai: {
            exercises: parsedAI.exercises || [],
            totalCaloriesBurned: Number(parsedAI.totalCaloriesBurned) || 0,
            explanation: parsedAI.explanation || ""
          },
          geminiAvailable: true,
          bodyWeightUsed: bodyWeight
        });

      } catch (gemErr: any) {
        console.error("[ESTIMATE ROUTE] Gemini query error. Bypassing to scientific fallback:", gemErr.message);
        return res.status(200).json({
          scientific: scientificResult,
          ai: null,
          geminiAvailable: false,
          error: `Gemini processing was unsuccessful: ${gemErr.message}`,
          bodyWeightUsed: bodyWeight
        });
      }
    } else {
      console.log("[ESTIMATE ROUTE] Gemini not configured. Returning scientific fallback.");
      return res.status(200).json({
        scientific: scientificResult,
        ai: null,
        geminiAvailable: false,
        bodyWeightUsed: bodyWeight
      });
    }

  } catch (err: any) {
    console.error("[ESTIMATE ROUTE] General failure:", err);
    return res.status(500).json({ error: "Failed to estimate workout calorie values." });
  }
});

router.delete("/workouts/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log(`[BACKEND ROUTE DELETE] Path: /api/workouts/${req.params.id}, userId: ${req.user!.id}`);
    // Fixed: Directly passing id and userId strings
    const ok = await DBService.workouts.deleteOne(req.params.id, req.user!.id);
    if (!ok) return res.status(404).json({ error: "Workout log not found." });
    return res.status(200).json({ success: true, message: "Workout successfully deleted." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete workout log." });
  }
});

// 4. SECURE AI WORKOUT PLANS ENDPOINTS
router.get("/workout-plans", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const plans = await DBService.workoutPlans.find({ userId: req.user!.id });
    return res.status(200).json(plans);
  } catch (err) {
    return res.status(500).json({ error: "Failed to query workout plans." });
  }
});

router.post("/workout-plans/generate", authMiddleware as any, AIController.generateWorkoutPlan as any);

router.put("/workout-plans/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await DBService.workoutPlans.findByIdAndUpdate(req.params.id, req.user!.id, req.body);
    if (!updated) return res.status(404).json({ error: "Workout plan not found." });
    return res.status(200).json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Failed to update workout plan." });
  }
});

router.delete("/workout-plans/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log(`[BACKEND ROUTE DELETE] Path: /api/workout-plans/${req.params.id}, userId: ${req.user!.id}`);
    // Fixed direct parameter strings pass
    const ok = await DBService.workoutPlans.deleteOne(req.params.id, req.user!.id);
    if (!ok) return res.status(404).json({ error: "Plan not found." });
    return res.status(200).json({ success: true, message: "Plan successfully removed." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to remove plan." });
  }
});

// 5. SECURE FOOD LOG Diary ENDPOINTS
router.get("/food-logs", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = await DBService.foodLogs.find({ userId: req.user!.id });
    return res.status(200).json(logs);
  } catch (err) {
    return res.status(500).json({ error: "Failed to load food log gallery." });
  }
});

router.post("/food-logs", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  const { mealType, date, foods } = req.body;

  if (!mealType || !date || !foods || foods.length === 0) {
    return res.status(400).json({ error: "Meal types, dates, and at least one logged food required." });
  }

  try {
    const userId = req.user!.id;
    let computedCalories = 0;
    let computedProtein = 0;
    let computedCarbs = 0;
    let computedFat = 0;

    const validatedFoods = foods.map((f: any) => {
      const servings = Number(f.servings) || 1;
      computedCalories += (f.calories || 0);
      computedProtein += (f.protein || 0);
      computedCarbs += (f.carbs || 0);
      computedFat += (f.fat || 0);

      return {
        name: f.name,
        calories: Number(f.calories) || 0,
        protein: Number(f.protein) || 0,
        carbs: Number(f.carbs) || 0,
        fat: Number(f.fat) || 0,
        servings: servings
      };
    });

    const newFoodLog = await DBService.foodLogs.create({
      userId,
      mealType,
      date,
      foods: validatedFoods,
      totalCalories: Math.round(computedCalories),
      totalProtein: Math.round(computedProtein * 10) / 10,
      totalCarbs: Math.round(computedCarbs * 10) / 10,
      totalFat: Math.round(computedFat * 10) / 10,
      source: req.body.source || "MANUAL",
      importedAt: req.body.importedAt || null
    });

    const streakInfo = (await DBService.streaks.findOne({ userId })) || { nutritionStreak: 0 };
    if (streakInfo.lastNutritionDate !== date) {
      let nextStreak = (streakInfo.nutritionStreak || 0) + 1;
      await DBService.streaks.updateOne(
        { userId },
        { nutritionStreak: nextStreak, lastNutritionDate: date }
      );
    }

    return res.status(201).json(newFoodLog);
  } catch (err) {
    console.error("Failed to upload food log", err);
    return res.status(500).json({ error: "Failed to log food details." });
  }
});

router.put("/food-logs/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { mealType, date, foods } = req.body;
    let computedCalories = 0;
    let computedProtein = 0;
    let computedCarbs = 0;
    let computedFat = 0;

    let updateData = { ...req.body };

    if (foods && foods.length > 0) {
      const validatedFoods = foods.map((f: any) => {
        const servings = Number(f.servings) || 1;
        computedCalories += (f.calories || 0);
        computedProtein += (f.protein || 0);
        computedCarbs += (f.carbs || 0);
        computedFat += (f.fat || 0);

        return {
          name: f.name,
          calories: Number(f.calories) || 0,
          protein: Number(f.protein) || 0,
          carbs: Number(f.carbs) || 0,
          fat: Number(f.fat) || 0,
          servings: servings,
          servingSize: f.servingSize || ""
        };
      });
      updateData.foods = validatedFoods;
      updateData.totalCalories = Math.round(computedCalories);
      updateData.totalProtein = Math.round(computedProtein * 10) / 10;
      updateData.totalCarbs = Math.round(computedCarbs * 10) / 10;
      updateData.totalFat = Math.round(computedFat * 10) / 10;
    }

    const updated = await DBService.foodLogs.findByIdAndUpdate(req.params.id, req.user!.id, updateData);
    if (!updated) return res.status(404).json({ error: "Food log not found." });
    return res.status(200).json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Failed to update food log." });
  }
});

router.delete("/food-logs/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log(`[BACKEND ROUTE DELETE] Path: /api/food-logs/${req.params.id}, userId: ${req.user!.id}`);
    // Fixed mapping signature
    const ok = await DBService.foodLogs.deleteOne(req.params.id, req.user!.id);
    if (!ok) return res.status(404).json({ error: "Log directory not found." });
    return res.status(200).json({ success: true, message: "Logged food item removed successfully." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to remove food logging entry." });
  }
});

// 6. SECURE DIET MEAL PLANS ENDPOINTS
router.get("/meal-plans", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const plan = await DBService.mealPlans.find({ userId: req.user!.id });
    return res.status(200).json(plan);
  } catch (err) {
    return res.status(500).json({ error: "Failed to load nutrition plans." });
  }
});

router.post("/meal-plans/generate", authMiddleware as any, AIController.generateMealPlan as any);
router.post("/nutrition/generate", authMiddleware as any, AIController.generateNutrition as any);
router.post("/ai-coach/chat", authMiddleware as any, AIController.chatWithFitnessCoach as any);

router.put("/meal-plans/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await DBService.mealPlans.findByIdAndUpdate(req.params.id, req.user!.id, req.body);
    if (!updated) return res.status(404).json({ error: "Meal plan not found." });
    return res.status(200).json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Failed to update meal plan." });
  }
});

router.delete("/meal-plans/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log(`[BACKEND ROUTE DELETE] Path: /api/meal-plans/${req.params.id}, userId: ${req.user!.id}`);
    // Fixed parameter signature
    const ok = await DBService.mealPlans.deleteOne(req.params.id, req.user!.id);
    if (!ok) return res.status(404).json({ error: "Nutrition plan not found." });
    return res.status(200).json({ success: true, message: "Meal plan successfully removed." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete meal plan." });
  }
});

// 7. SECURE PROGRESS PHOTO GALLERY ENDPOINTS
router.get("/progress-photos", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const photos = await DBService.progressPhotos.find({ userId: req.user!.id });
    return res.status(200).json(photos);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch gallery." });
  }
});

router.post("/progress-photos", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  const { imageBase64, caption, weight, date } = req.body;

  if (!imageBase64 || !date) {
    return res.status(400).json({ error: "Full image details and date parameter are required." });
  }

  try {
    const userId = req.user!.id;
    const imageUrl = await CloudinaryService.uploadImage(imageBase64);

    const newPhoto = await DBService.progressPhotos.create({
      userId,
      imageUrl,
      caption: caption || "",
      weight: Number(weight) || 0,
      date
    });

    return res.status(201).json(newPhoto);
  } catch (err) {
    console.error("Gallery upload error", err);
    return res.status(500).json({ error: "Failed to upload progress photos." });
  }
});

router.put("/progress-photos/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { imageBase64, caption, weight, date } = req.body;
    let updateData = { ...req.body };
    delete updateData.imageBase64; // Don't persist raw base64 directly

    if (imageBase64) {
      const CloudinaryService = require("../services/cloudinaryService").CloudinaryService;
      const imageUrl = await CloudinaryService.uploadImage(imageBase64);
      updateData.imageUrl = imageUrl;
    }

    const updated = await DBService.progressPhotos.findByIdAndUpdate(req.params.id, req.user!.id, updateData);
    if (!updated) return res.status(404).json({ error: "Progress photo not found." });
    return res.status(200).json(updated);
  } catch (err) {
    console.error("Failed to update progress photo", err);
    return res.status(500).json({ error: "Failed to update progress photo." });
  }
});

router.delete("/progress-photos/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log(`[BACKEND ROUTE DELETE] Path: /api/progress-photos/${req.params.id}, userId: ${req.user!.id}`);
    // Fixed wrapper clean signature pass
    const ok = await DBService.progressPhotos.deleteOne(req.params.id, req.user!.id);
    if (!ok) return res.status(404).json({ error: "Progress photo not found." });
    return res.status(200).json({ success: true, message: "Photo successfully removed from gallery." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete photo from logs." });
  }
});

// 8. SECURE BODY MEASUREMENTS ENDPOINTS
router.get("/measurements", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const m = await DBService.bodyMeasurements.find({ userId: req.user!.id });
    return res.status(200).json(m);
  } catch (err) {
    return res.status(500).json({ error: "Failed to get metric history." });
  }
});

router.post("/measurements", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  const { date, weight, bodyFatPercent, chest, arms, waist, hips, thighs } = req.body;

  if (!date) {
    return res.status(400).json({ error: "Date parameter is required to track measurements." });
  }

  try {
    const userId = req.user!.id;
    const updateData = {
      weight: Number(weight) || 0,
      bodyFatPercent: Number(bodyFatPercent) || 0,
      chest: Number(chest) || 0,
      arms: Number(arms) || 0,
      waist: Number(waist) || 0,
      hips: Number(hips) || 0,
      thighs: Number(thighs) || 0
    };

    const bm = await DBService.bodyMeasurements.findOneAndUpdate({ userId, date }, updateData);

    if (weight) {
      const streakInfo = (await DBService.streaks.findOne({ userId })) || { weightTrackerStreak: 0 };
      if (streakInfo.lastWeightDate !== date) {
        await DBService.streaks.updateOne(
          { userId },
          {
            weightTrackerStreak: (streakInfo.weightTrackerStreak || 0) + 1,
            lastWeightDate: date
          }
        );
      }

      await DBService.users.findByIdAndUpdate(userId, { weight: Number(weight) });
    }

    return res.status(201).json(bm);
  } catch (err) {
    console.error("Metric syncing failure", err);
    return res.status(500).json({ error: "Failed to save measurement values." });
  }
});

router.delete("/measurements/:id", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const ok = await DBService.bodyMeasurements.deleteOne(id, userId);
    if (!ok) {
      return res.status(404).json({ error: "Measurement record not found or unauthorized." });
    }
    return res.status(200).json({ success: true, message: "Measurement successfully removed." });
  } catch (err) {
    console.error("Metric deletion failure", err);
    return res.status(500).json({ error: "Failed to delete measurement." });
  }
});

// 9. SECURE ENCRYPTED USDA SEARCH DIRECTORY
router.get("/usda/search", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  const query = String(req.query.q || "").trim();
  if (!query) {
    return res.status(400).json({ error: "Query query parameter cannot be empty." });
  }

  try {
    const results = await USDAService.searchFoods(query);
    return res.status(200).json(results);
  } catch (err) {
    return res.status(500).json({ error: "Food search failed." });
  }
});

// 10. SECURE ADMIN DIRECTORY ENDPOINTS
router.get("/admin/stats", authMiddleware as any, requireAdmin as any, adminController.getAdminStats as any);
router.post("/admin/exercises", authMiddleware as any, requireAdmin as any, adminController.addAdminExercise as any);
router.post("/admin/foods", authMiddleware as any, requireAdmin as any, adminController.addAdminFood as any);

// 11. SECURE REPORTS ENDPOINTS
router.get("/reports/download", authMiddleware as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { format, type } = req.query;

    const user = await DBService.users.findOne({ id: userId });
    if (!user) return res.status(404).json({ error: "User profile missing" });

    if (type === "fitness") {
      const workouts = await DBService.workouts.find({ userId });
      if (format === "csv") {
        let csv = "ID,Date,Workout Name,Category,Duration (mins),Intensity,Calories Burned,Notes\n";
        workouts.forEach((w: any) => {
          csv += `${w.id || w._id},"${w.date || ""}","${w.title || "Workout"}","${w.category || "General"}",${w.totalDuration || 0},"${w.intensity || "Medium"}",${w.totalCaloriesBurned || 0},"${w.notes || ""}"\n`;
        });
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=fittrack_workout_report.csv");
        return res.send(csv);
      } else {
        let html = `<html><head><title>Workout Summary</title><style>body { font-family: sans-serif; padding: 40px; color: #333; } h1 { color: #0284c7; } table { width:100%; border-collapse: collapse; margin-top: 20px; } th, td { border: 1px solid #ddd; padding: 12px; text-align: left; } th { background-color: #f3f4f6; }</style></head><body>`;
        html += `<h1>FitTrack AI - Workout History Report</h1>`;
        html += `<p>Generated for: <strong>${user.name}</strong> (${user.email})</p>`;
        html += `<p>Status Goals: <strong>${user.fitnessGoal || "General"}</strong></p>`;
        html += `<table><thead><tr><th>Date</th><th>Workout</th><th>Duration</th><th>Burned</th></tr></thead><tbody>`;
        workouts.forEach((w: any) => {
          html += `<tr><td>${w.date || ""}</td><td>${w.title || "Workout"}</td><td>${w.totalDuration || 0} min</td><td>${w.totalCaloriesBurned || 0} kcal</td></tr>`;
        });
        html += `</tbody></table><button onclick="window.print()" style="margin-top:20px; padding:10px 20px; background:#0284c7; color:#fff; border:none; border-radius:4px; cursor:pointer;">Print report</button></body></html>`;
        res.setHeader("Content-Type", "text/html");
        return res.send(html);
      }
    } else if (type === "nutrition") {
      const foods = await DBService.foodLogs.find({ userId });
      if (format === "csv") {
        let csv = "ID,Date,Meal Type,Foods,Calories,Protein,Fat,Carbs\n";
        foods.forEach((f: any) => {
          const names = (f.foods || []).map((x: any) => x.name).join("; ");
          csv += `${f.id || f._id},"${f.date || ""}","${f.mealType || ""}","${names}",${f.totalCalories || 0},${f.totalProtein || 0},${f.totalFat || 0},${f.totalCarbs || 0}\n`;
        });
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=fittrack_nutrition_report.csv");
        return res.send(csv);
      } else {
        let html = `<html><head><title>Nutrition Summary</title><style>body { font-family: sans-serif; padding: 40px; color: #333; } h1 { color: #16a34a; } table { width:100%; border-collapse: collapse; margin-top: 20px; } th, td { border: 1px solid #ddd; padding: 12px; text-align: left; } th { background-color: #f3f4f6; }</style></head><body>`;
        html += `<h1>FitTrack AI - Nutrition Journal Report</h1>`;
        html += `<p>Generated for: <strong>${user.name}</strong></p>`;
        html += `<table><thead><tr><th>Date</th><th>Meal Type</th><th>Foods</th><th>Kcal</th></tr></thead><tbody>`;
        foods.forEach((f: any) => {
          const names = (f.foods || []).map((x: any) => `${x.name || ""} (${x.servings || 1} serving)`).join(", ");
          html += `<tr><td>${f.date || ""}</td><td>${f.mealType || ""}</td><td>${names}</td><td>${f.totalCalories || 0} kcal</td></tr>`;
        });
        html += `</tbody></table><button onclick="window.print()" style="margin-top:20px; padding:10px 20px; background:#16a34a; color:#fff; border:none; border-radius:4px; cursor:pointer;">Print report</button></body></html>`;
        res.setHeader("Content-Type", "text/html");
        return res.send(html);
      }
    } else {
      const weightLogs = await DBService.bodyMeasurements.find({ userId });
      if (format === "csv") {
        let csv = "ID,Date,Weight (kg),Body Fat %,Chest (cm),Arms (cm),Waist (cm),Hips (cm),Thighs (cm)\n";
        weightLogs.forEach((w: any) => {
          csv += `${w.id || w._id},"${w.date || ""}",${w.weight || 0},${w.bodyFatPercent || ""},${w.chest || ""},${w.arms || ""},${w.waist || ""},${w.hips || ""},${w.thighs || ""}\n`;
        });
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=fittrack_progress_report.csv");
        return res.send(csv);
      } else {
        let html = `<html><head><title>Metrics History</title><style>body { font-family: sans-serif; padding: 40px; color: #333; } h1 { color: #8b5cf6; } table { width:100%; border-collapse: collapse; margin-top: 20px; } th, td { border: 1px solid #ddd; padding: 12px; text-align: left; } th { background-color: #f3f4f6; }</style></head><body>`;
        html += `<h1>FitTrack AI - Body Metrics Evolution Report</h1>`;
        html += `<p>Generated for: <strong>${user.name}</strong></p>`;
        html += `<table><thead><tr><th>Date</th><th>Weight</th><th>Body Fat %</th><th>Chest</th><th>Waist</th><th>Hips</th></tr></thead><tbody>`;
        weightLogs.forEach((w: any) => {
          html += `<tr><td>${w.date || ""}</td><td>${w.weight || 0} kg</td><td>${w.bodyFatPercent || 0}%</td><td>${w.chest || 0}cm</td><td>${w.waist || 0}cm</td><td>${w.hips || 0}cm</td></tr>`;
        });
        html += `</tbody></table><button onclick="window.print()" style="margin-top:20px; padding:10px 20px; background:#8b5cf6; color:#fff; border:none; border-radius:4px; cursor:pointer;">Print report</button></body></html>`;
        res.setHeader("Content-Type", "text/html");
        return res.send(html);
      }
    }
  } catch (err) {
    res.status(500).json({ error: "Failed to download custom report." });
  }
});

export default router;
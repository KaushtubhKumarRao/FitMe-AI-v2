import { Router } from "express";
import { AIController } from "../controllers/aiController.js";
const aiController = AIController as any;
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

// Workouts Routine Sector
router.get("/workout-plan", authenticateToken, aiController.getWorkoutPlans);
router.post("/workout-plan/generate", authenticateToken, aiController.generateWorkoutPlan);
router.delete("/workout-plan/:id", authenticateToken, aiController.deleteWorkoutPlan);

// Nutrition Meal Sector
router.get("/meal-plan", authenticateToken, aiController.getMealPlans);
router.post("/meal-plan/generate", authenticateToken, aiController.generateMealPlan);
router.delete("/meal-plan/:id", authenticateToken, aiController.deleteMealPlan);

export default router;

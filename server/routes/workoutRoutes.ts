import { Router } from "express";
import { workoutController } from "../controllers/workoutController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.get("/", authenticateToken, workoutController.getWorkouts);
router.post("/", authenticateToken, workoutController.addWorkout);
router.put("/:id", authenticateToken, workoutController.updateWorkout);
router.delete("/:id", authenticateToken, workoutController.deleteWorkout);

router.post("/calculate-calories", authenticateToken, workoutController.calculateCalories);

export default router;

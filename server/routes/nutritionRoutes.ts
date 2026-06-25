import { Router } from "express";
import { nutritionController } from "../controllers/nutritionController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.get("/", authenticateToken, nutritionController.getNutritionLogs);
router.post("/", authenticateToken, nutritionController.logFood);
router.put("/:id", authenticateToken, nutritionController.updateFoodLog);
router.delete("/:id", authenticateToken, nutritionController.deleteFoodLog);

router.get("/search", nutritionController.searchFoods); // Searched during meal logging

export default router;

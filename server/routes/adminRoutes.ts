import { Router } from "express";
import { adminController } from "../controllers/adminController.js";
import { authenticateToken, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/stats", authenticateToken, requireAdmin, adminController.getAdminStats);
router.post("/exercises", authenticateToken, requireAdmin, adminController.addAdminExercise);
router.post("/foods", authenticateToken, requireAdmin, adminController.addAdminFood);

export default router;

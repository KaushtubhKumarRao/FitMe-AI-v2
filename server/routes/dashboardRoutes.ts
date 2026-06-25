import { Router } from "express";
import { dashboardController } from "../controllers/dashboardController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.get("/", authenticateToken, dashboardController.getDashboard);
router.post("/water", authenticateToken, dashboardController.updateWater);

export default router;

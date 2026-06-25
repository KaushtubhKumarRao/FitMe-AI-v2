import { Router } from "express";
import { progressController } from "../controllers/progressController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

// Body Measurements APIs
router.get("/measurements", authenticateToken, progressController.getMeasurements);
router.post("/measurements", authenticateToken, progressController.addMeasurement);
router.delete("/measurements/:id", authenticateToken, progressController.deleteMeasurement);

// Progress Photos APIs
router.get("/progress-photos", authenticateToken, progressController.getPhotos);
router.post("/progress-photos", authenticateToken, progressController.uploadPhoto);
router.delete("/progress-photos/:id", authenticateToken, progressController.deletePhoto);

export default router;

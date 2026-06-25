import { Router } from "express";
import { DBService } from "../services/dbService.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.get("/download", authenticateToken, async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const { format, type } = req.query; // format: 'csv' | 'html', type: 'fitness' | 'nutrition' | 'progress'

    const user = req.user;
    if (!user) return res.status(404).json({ error: "User profile missing" });

    if (type === "fitness") {
      const workouts = await DBService.workouts.find({ userId });
      if (format === "csv") {
        let csv = "ID,Date,Workout Name,Category,Duration (mins),Intensity,Calories Burned,Notes\n";
        workouts.forEach((w: any) => {
          csv += `${w.id || w._id},"${w.date}","${w.name}","${w.category}",${w.duration},"${w.intensity}",${w.caloriesBurned},"${w.notes || ""}"\n`;
        });
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=fittrack_workout_report.csv");
        return res.send(csv);
      } else {
        let html = `<html><head><title>Workout Summary</title><style>body { font-family: sans-serif; padding: 40px; color: #333; } h1 { color: #0284c7; } table { width:100%; border-collapse: collapse; margin-top: 20px; } th, td { border: 1px solid #ddd; padding: 12px; text-align: left; } th { background-color: #f3f4f6; }</style></head><body>`;
        html += `<h1>FitTrack AI - Workout History Report</h1>`;
        html += `<p>Generated for: <strong>${user.name}</strong> (${user.email})</p>`;
        html += `<p>Status Goals: <strong>${user.fitnessGoal}</strong> | Level: <strong>${user.level}</strong></p>`;
        html += `<table><thead><tr><th>Date</th><th>Workout</th><th>Category</th><th>Duration</th><th>Intensity</th><th>Burned</th></tr></thead><tbody>`;
        workouts.forEach((w: any) => {
          html += `<tr><td>${w.date}</td><td>${w.name}</td><td>${w.category}</td><td>${w.duration} min</td><td>${w.intensity}</td><td>${w.caloriesBurned} kcal</td></tr>`;
        });
        html += `</tbody></table><button onclick="window.print()" style="margin-top:20px; padding:10px 20px; background:#0284c7; color:#fff; border:none; border-radius:4px; cursor:pointer;">Print report</button></body></html>`;
        res.setHeader("Content-Type", "text/html");
        return res.send(html);
      }
    } else if (type === "nutrition") {
      const foods = await DBService.foodLogs.find({ userId });
      if (format === "csv") {
        let csv = "ID,Date,Category,Food Name,Protein (g),Fat (g),Carbs (g),Sodium (mg),Calories\n";
        foods.forEach((f: any) => {
          csv += `${f.id || f._id},"${f.date}","${f.category}","${f.foodName}",${f.protein},${f.fat},${f.carbs},${f.sodium || 0},${f.calories}\n`;
        });
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=fittrack_nutrition_report.csv");
        return res.send(csv);
      } else {
        let html = `<html><head><title>Nutrition Summary</title><style>body { font-family: sans-serif; padding: 40px; color: #333; } h1 { color: #16a34a; } table { width:100%; border-collapse: collapse; margin-top: 20px; } th, td { border: 1px solid #ddd; padding: 12px; text-align: left; } th { background-color: #f3f4f6; }</style></head><body>`;
        html += `<h1>FitTrack AI - Nutrition Journal Report</h1>`;
        html += `<p>Generated for: <strong>${user.name}</strong> | Daily target: <strong>${user.tdee || 2000} kcal</strong></p>`;
        html += `<table><thead><tr><th>Date</th><th>Meal Type</th><th>Food Item</th><th>Protein</th><th>Fat</th><th>Carbs</th><th>Kcal</th></tr></thead><tbody>`;
        foods.forEach((f: any) => {
          html += `<tr><td>${f.date}</td><td>${f.category}</td><td>${f.foodName}</td><td>${f.protein}g</td><td>${f.fat}g</td><td>${f.carbs}g</td><td>${f.calories} kcal</td></tr>`;
        });
        html += `</tbody></table><button onclick="window.print()" style="margin-top:20px; padding:10px 20px; background:#16a34a; color:#fff; border:none; border-radius:4px; cursor:pointer;">Print report</button></body></html>`;
        res.setHeader("Content-Type", "text/html");
        return res.send(html);
      }
    } else {
      const weightLogs = await DBService.bodyMeasurements.find({ userId });
      if (format === "csv") {
        let csv = "ID,Date,Weight (kg),Chest (cm),Waist (cm),Hips (cm),Biceps (cm),Thighs (cm)\n";
        weightLogs.forEach((w: any) => {
          csv += `${w.id || w._id},"${w.date}",${w.weight},${w.chest || ""},${w.waist || ""},${w.hips || ""},${w.biceps || ""},${w.thighs || ""}\n`;
        });
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=fittrack_progress_report.csv");
        return res.send(csv);
      } else {
        let html = `<html><head><title>Metrics History</title><style>body { font-family: sans-serif; padding: 40px; color: #333; } h1 { color: #8b5cf6; } table { width:100%; border-collapse: collapse; margin-top: 20px; } th, td { border: 1px solid #ddd; padding: 12px; text-align: left; } th { background-color: #f3f4f6; }</style></head><body>`;
        html += `<h1>FitTrack AI - Body Metrics Evolution Report</h1>`;
        html += `<p>Generated for: <strong>${user.name}</strong> | Initial weight: <strong>${weightLogs[0]?.weight || user.weight} kg</strong> --> Current weight: <strong>${user.weight} kg</strong></p>`;
        html += `<table><thead><tr><th>Date</th><th>Weight</th><th>Chest</th><th>Waist</th><th>Hips</th><th>Biceps</th><th>Thighs</th></tr></thead><tbody>`;
        weightLogs.forEach((w: any) => {
          html += `<tr><td>${w.date}</td><td>${w.weight} kg</td><td>${w.chest ? w.chest + 'cm' : '-'}</td><td>${w.waist ? w.waist + 'cm' : '-'}</td><td>${w.hips ? w.hips + 'cm' : '-'}</td><td>${w.biceps ? w.biceps + 'cm' : '-'}</td><td>${w.thighs ? w.thighs + 'cm' : '-'}</td></tr>`;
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

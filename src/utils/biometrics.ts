export interface BiometricsInput {
  weight: number;
  height: number;
  age: number;
  gender: string;
  goal: string;
  activityLevel: number;
}

export interface BiometricsResult {
  bmr: number;
  tdee: number;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
}

/**
 * Single shared calculation engine for TDEE, BMR, and macronutrient targets.
 * Ensures complete metric consistency across the entire application (Dashboard, Biometrics, AI, etc.)
 */
export function calculateBiometrics({
  weight,
  height,
  age,
  gender,
  goal,
  activityLevel
}: BiometricsInput): BiometricsResult {
  const w = weight || 70;
  const h = height || 175;
  const a = age || 28;
  const g = String(gender || "Male").trim().toLowerCase();
  const act = Number(activityLevel) || 1.55;
  const gl = String(goal || "Maintenance").trim();

  // 1. Calculate BMR (Mifflin-St Jeor)
  let bmrValue = (10 * w) + (6.25 * h) - (5 * a);
  if (g === "female" || g === "f") {
    bmrValue -= 161;
  } else if (g === "other" || g === "o" || g === "non-binary") {
    bmrValue -= 78;
  } else {
    bmrValue += 5; // Male
  }
  const bmr = Math.round(bmrValue);

  // 2. Calculate TDEE
  const tdee = Math.round(bmr * act);

  // 3. Goal-Based Target Calories
  let targetCalories = tdee;
  if (gl === "Fat Loss" || gl.toLowerCase().includes("loss") || gl.toLowerCase().includes("cut") || gl.toLowerCase().includes("shred")) {
    targetCalories = tdee - 500;
  } else if (gl === "Muscle Gain" || gl.toLowerCase().includes("gain") || gl.toLowerCase().includes("bulk")) {
    targetCalories = tdee + 300;
  }
  targetCalories = Math.max(800, Math.round(targetCalories));

  // 4. Goal-Based Macros (consistent with App.tsx and other sections)
  let proteinMultiplier = 1.6;
  if (gl === "Fat Loss" || gl.toLowerCase().includes("loss") || gl.toLowerCase().includes("cut") || gl.toLowerCase().includes("shred")) {
    proteinMultiplier = 2.2;
  } else if (gl === "Muscle Gain" || gl.toLowerCase().includes("gain") || gl.toLowerCase().includes("bulk")) {
    proteinMultiplier = 2.0;
  }
  const targetProtein = Math.max(0, Math.round(w * proteinMultiplier));
  const targetFat = Math.max(0, Math.round(w * 0.9));

  // 5. Remaining Carbs
  const remainingCalories = targetCalories - (targetProtein * 4) - (targetFat * 9);
  const targetCarbs = Math.max(0, Math.round(remainingCalories / 4));

  return {
    bmr,
    tdee,
    targetCalories,
    targetProtein,
    targetCarbs,
    targetFat
  };
}

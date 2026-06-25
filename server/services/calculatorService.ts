export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export class CalculatorService {
  /**
   * Returns a specific MET value based on the exercise name.
   */
  static getMETValue(name: string): number {
    const norm = (name || "").toLowerCase().trim();
    if (norm.includes("dumbbell curl")) return 3.0;
    if (norm.includes("preacher curl")) return 2.8;
    if (norm.includes("hammer curl")) return 2.5;
    if (norm.includes("curl")) return 2.9;
    if (norm.includes("squat")) return 5.5;
    if (norm.includes("bench press")) return 4.0;
    if (norm.includes("deadlift")) return 6.0;
    if (norm.includes("running") || norm.includes("run")) return 9.8;
    if (norm.includes("cycling") || norm.includes("cycle")) return 7.5;
    
    // generalized fallbacks
    if (norm.includes("press") || norm.includes("lift") || norm.includes("strength") || norm.includes("weight")) return 4.5;
    if (norm.includes("walk")) return 3.5;
    if (norm.includes("swim")) return 8.0;
    if (norm.includes("yoga")) return 2.5;
    if (norm.includes("hiit") || norm.includes("crossfit")) return 8.5;
    
    return 5.0; // standard default
  }

  /**
   * Estimates energy burned doing a registered sport/exercise using body MET values.
   * Burn Formula: Calories = MET * Weight(kg) * Duration(hrs)
   */
  static estimateExerciseBurn(weightKg: number, metValue: number, durationMinutes: number): number {
    const hours = durationMinutes / 60;
    const bodyWeight = weightKg || 70; // standard default
    const estimate = metValue * bodyWeight * hours;
    return Math.round(estimate);
  }

  /**
   * Calculates scientific calories with resistance weight volumes and intensity factors.
   * Volume = sets * reps * weight
   * Intensity Multiplier = 1 + (volume / 10000)
   * Final Calories = round(baseCalories * intensityMultiplier)
   */
  static calculateScientificCalories(
    weightKg: number,
    name: string,
    durationMinutes: number,
    sets: number,
    reps: number,
    weightRef: number
  ): {
    volume: number;
    metUsed: number;
    baseCalories: number;
    intensityMultiplier: number;
    finalCalories: number;
  } {
    const metUsed = this.getMETValue(name);
    const baseCalories = this.estimateExerciseBurn(weightKg, metUsed, durationMinutes);
    const volume = (sets || 0) * (reps || 0) * (weightRef || 0);
    const intensityMultiplier = 1 + (volume / 10000);
    const finalCalories = Math.round(baseCalories * intensityMultiplier);

    return {
      volume,
      metUsed,
      baseCalories,
      intensityMultiplier,
      finalCalories
    };
  }

  /**
   * Recalculates nutritional macronutrient distributions based on dietary target preferences
   * Standard breakdowns:
   *  - Balanced: 45% Carbs, 30% Protein, 25% Fat
   *  - High Protein (Bulk/Strength): 40% Carbs, 35% Protein, 25% Fat
   *  - Low Carb / Ketogenic: 10% Carbs, 30% Protein, 60% Fat
   */
  static calculateMacroTargets(calories: number, ratioStyle: "balanced" | "high-protein" | "keto"): MacroTargets {
    const targetCals = calories || 2000;
    let proteinPct = 0.30;
    let carbsPct = 0.45;
    let fatPct = 0.25;

    if (ratioStyle === "high-protein") {
      proteinPct = 0.35;
      carbsPct = 0.40;
      fatPct = 0.25;
    } else if (ratioStyle === "keto") {
      proteinPct = 0.30;
      carbsPct = 0.05;
      fatPct = 0.65;
    }

    // Conversions: 1g Protein = 4cal, 1g Carb = 4cal, 1g Fat = 9cal
    const proteinGrams = Math.round((targetCals * proteinPct) / 4);
    const carbsGrams = Math.round((targetCals * carbsPct) / 4);
    const fatGrams = Math.round((targetCals * fatPct) / 9);

    return {
      calories: targetCals,
      protein: proteinGrams,
      carbs: carbsGrams,
      fat: fatGrams
    };
  }

  /**
   * Calculates Basal Metabolic Rate using Mifflin-St Jeor formula
   */
  static calculateBMR(weightKg: number, heightCm: number, ageYears: number, gender: "male" | "female" = "male"): number {
    let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * ageYears);
    if (gender === "male") {
      bmr += 5;
    } else {
      bmr -= 161;
    }
    return Math.round(bmr);
  }

  /**
   * Standard Mifflin-St Jeor formula + TDEE + Goal based macro calculator
   */
  static calculateBiometricTargets(params: {
    age: number;
    height: number;
    weight: number;
    gender: string;
    goal: string;
    activityLevel?: number;
  }) {
    const age = Number(params.age) || 28;
    const height = Number(params.height) || 175;
    const weight = Number(params.weight) || 70;
    const gender = (params.gender || "Male").trim();
    const goal = (params.goal || "Maintenance").trim();
    const actLevel = Number(params.activityLevel) || 1.55;

    // 1. Calculate BMR
    const g = gender.toLowerCase();
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    if (g === "female") {
      bmr -= 161;
    } else if (g === "other") {
      bmr -= 78;
    } else {
      bmr += 5;
    }
    bmr = Math.round(bmr);

    // 2. Calculate TDEE
    const tdee = Math.round(bmr * actLevel);

    // 3. Goal-Based Target Calories
    let calories = tdee;
    if (goal === "Fat Loss") {
      calories = tdee - 500;
    } else if (goal === "Muscle Gain") {
      calories = tdee + 300;
    }
    calories = Math.max(0, Math.round(calories));

    // 4. Goal-Based Target Protein & Fat
    let proteinMultiplier = 1.6;
    if (goal === "Fat Loss") {
      proteinMultiplier = 2.2;
    } else if (goal === "Muscle Gain") {
      proteinMultiplier = 2.0;
    }
    let protein = Math.max(0, Math.round(weight * proteinMultiplier));
    let fat = Math.max(0, Math.round(weight * 0.9));

    // 5. Remaining Carbs
    const remainingCalories = calories - (protein * 4) - (fat * 9);
    let carbs = Math.max(0, Math.round(remainingCalories / 4));

    return {
      bmr,
      tdee,
      calories,
      protein,
      carbs,
      fat
    };
  }
}

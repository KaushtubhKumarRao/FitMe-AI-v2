export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  age: number;
  height: number;
  weight: number;
  gender: string;
  goal: string;
  activityLevel: number;
  bmr: number;
  tdee: number;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  lastLogin?: string;
  createdAt?: string;
}

export interface UserStreak {
  workoutStreak: number;
  nutritionStreak: number;
  weightTrackerStreak: number;
  lastWorkoutDate?: string;
  lastNutritionDate?: string;
  lastWeightDate?: string;
}

export interface ExerciseLog {
  name: string;
  sets: number;
  reps: number;
  weight: number;
  durationMinutes: number;
  caloriesBurned: number;
}

export interface WorkoutLog {
  id?: string;
  _id?: string;
  title: string;
  date: string; // YYYY-MM-DD
  exercises: ExerciseLog[];
  totalDuration: number;
  totalCaloriesBurned: number;
}

export interface FoodItemLog {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servings: number;
  servingSize?: string;
}

export interface FoodLog {
  id?: string;
  _id?: string;
  mealType: string; // "Breakfast", "Lunch", "Dinner", "Snack"
  date: string; // YYYY-MM-DD
  foods: FoodItemLog[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  source?: string;
  importedAt?: string;
}

export interface WorkoutPlanDay {
  dayName: string;
  exercises: {
    name: string;
    recommendation: string;
    instructions?: string;
  }[];
}

export interface WorkoutPlan {
  id?: string;
  _id?: string;
  name: string;
  goal: string;
  days: WorkoutPlanDay[];
  createdAt: string;
  summary?: string;
  analysis?: string[];
  weeklySplit?: string[];
  weeklyProgression?: {
    week1?: string;
    week2?: string;
    week3?: string;
    week4?: string;
  };
  richDays?: {
    day: number;
    title: string;
    focus: string;
    estimatedDuration: number;
    exercises: {
      name: string;
      sets: number;
      reps: string;
      restSeconds: number;
    }[];
  }[];
}

export interface MealPlanItem {
  mealName: string;
  description: string;
  macros: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface MealPlan {
  id?: string;
  _id?: string;
  name: string;
  targetGoal: string;
  meals: MealPlanItem[];
  createdAt: string;
}

export interface ProgressPhoto {
  id?: string;
  _id?: string;
  imageUrl: string;
  caption?: string;
  weight?: number;
  date: string;
}

export interface BodyMeasurement {
  id?: string;
  _id?: string;
  date: string;
  weight: number;
  bodyFatPercent: number;
  chest: number;
  arms: number;
  waist: number;
  hips: number;
  thighs: number;
}

export interface USDAFoodResult {
  id: string;
  name: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  servingSize?: string;
}

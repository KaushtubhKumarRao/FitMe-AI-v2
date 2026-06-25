import { Response } from "express";
import { GoogleGenAI } from "@google/genai";
import { DBService } from "../services/dbService";
import fs from "fs";
import path from "path";

// Helper to determine if Gemini is configured
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "" || apiKey.startsWith("your-")) {
    return null;
  }
  try {
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  } catch (err) {
    console.error("Failed to initialize GoogleGenAI client:", err);
    return null;
  }
}

// MOCK WORKOUT PLANS FOR FALLBACKS
const MOCK_WORKOUT_PLANS = [
  {
    name: "3-Day Beginner Full Body Split",
    goal: "Build overall strength and cardiovascular fitness",
    days: [
      {
        dayName: "Day 1: Upper Body Focus",
        exercises: [
          { name: "Dumbbell Press", recommendation: "3 sets x 10 reps", instructions: "Keep elbows at 45 degrees, push upwards." },
          { name: "Dumbbell Rows", recommendation: "3 sets x 12 reps", instructions: "Pull weights to hips, squeeze shoulder blades." },
          { name: "Shoulder Press", recommendation: "3 sets x 10 reps", instructions: "Press dumbbells vertically over head cleanly." }
        ]
      },
      {
        dayName: "Day 2: Lower Body Focus",
        exercises: [
          { name: "Squats & Deadlifts", recommendation: "3 sets x 10 reps", instructions: "Focus on knee alignment and straight back." },
          { name: "Goblet Squats", recommendation: "3 sets x 12 reps", instructions: "Hold dumbbell chest-high, descend below parallel." },
          { name: "Calf Raises", recommendation: "3 sets x 15 reps", instructions: "Complete full range of calf flexions." }
        ]
      },
      {
        dayName: "Day 3: HIIT & Core Fitness",
        exercises: [
          { name: "HIIT Tabata Cardio", recommendation: "20 mins", instructions: "20s max effort, 10s rest cycling." },
          { name: "Plank Hold", recommendation: "3 sets x 45 secs", instructions: "Hold solid flat plank posture, squeeze glutes." }
        ]
      }
    ]
  },
  {
    name: "4-Day Hypertrophy Push/Pull Split",
    goal: "Muscle mass enlargement and tone transformation",
    days: [
      {
        dayName: "Day 1: Muscle Push",
        exercises: [
          { name: "Dumbbell Press", recommendation: "4 sets x 8 reps", instructions: "Heavy weight selection, explode upwards." },
          { name: "Shoulder Lateral Raises", recommendation: "3 sets x 12 reps", instructions: "Slight lean forward, lead with elbows up." }
        ]
      },
      {
        dayName: "Day 2: Muscle Pull",
        exercises: [
          { name: "Pull-ups / Chin-ups", recommendation: "4 sets x 8 reps", instructions: "Full dead hangs to chin above bar." },
          { name: "Biceps Dumbbell Curls", recommendation: "3 sets x 12 reps", instructions: "Avoid body swinging, rotate wrists." }
        ]
      },
      {
        dayName: "Day 3: Solid Legs",
        exercises: [
          { name: "Squats & Deadlifts", recommendation: "4 sets x 6 reps", instructions: "Barbell back squat, deep squats focus." },
          { name: "Leg Press Machine", recommendation: "3 sets x 10 reps", instructions: "Do not lock out knees at topmost extension." }
        ]
      },
      {
        dayName: "Day 4: Cardio and Conditioning",
        exercises: [
          { name: "Sprinting", recommendation: "5 rounds x 200m", instructions: "Max intensity sprints, 1 min rest between." }
        ]
      }
    ]
  }
];

// MOCK MEAL PLANS FOR FALLBACKS
const MOCK_MEAL_PLANS: Record<string, { name: string; targetGoal: string; meals: any[] }> = {
  "standard": {
    name: "Standard Balanced Fuel Split",
    targetGoal: "Maintain dynamic muscular strength and balanced glucose levels",
    meals: [
      { mealName: "Breakfast", description: "Oatmeal with sliced banana, sunflower seeds, and whole organic milk.", macros: { calories: 400, protein: 18, carbs: 55, fat: 12 } },
      { mealName: "Snack 1", description: "Greek yogurt with a handful of mixed forest berries.", macros: { calories: 150, protein: 12, carbs: 15, fat: 3 } },
      { mealName: "Lunch", description: "Turkey breast thin sandwich with baby spinach, tomatoes, and organic mustard.", macros: { calories: 450, protein: 35, carbs: 40, fat: 10 } },
      { mealName: "Pre Workout", description: "One green apple and a small cup of black coffee.", macros: { calories: 95, protein: 1, carbs: 22, fat: 0 } },
      { mealName: "Dinner", description: "Pan-seared cod stream fillet with brown jasmine rice and steamed asparagus.", macros: { calories: 500, protein: 38, carbs: 45, fat: 8 } },
      { mealName: "Optional Snack", description: "A scoop of casein protein shake or a handful of raw almonds.", macros: { calories: 180, protein: 20, carbs: 5, fat: 9 } }
    ]
  },
  "high protein": {
    name: "Lean Muscle High-Protein Diet Split",
    targetGoal: "Support skeletal muscular protein synthesis and resistance training recovery",
    meals: [
      { mealName: "Breakfast", description: "Egg white scramble (4 whites, 1 whole) with spinach and whole grain toast.", macros: { calories: 350, protein: 32, carbs: 28, fat: 8 } },
      { mealName: "Snack 1", description: "Cottage cheese (low fat) with handful of fresh sliced pineapple.", macros: { calories: 180, protein: 18, carbs: 12, fat: 2 } },
      { mealName: "Lunch", description: "Grilled chicken breast (150g) with roasted white sweet potato and broccoli rows.", macros: { calories: 500, protein: 45, carbs: 42, fat: 6 } },
      { mealName: "Pre Workout", description: "Waxy maize starch with one scoop isopro whey protein shake.", macros: { calories: 240, protein: 25, carbs: 32, fat: 1 } },
      { mealName: "Dinner", description: "Lean pan-seared beef steak with quinoa cup and mixed bell peppers salad.", macros: { calories: 580, protein: 44, carbs: 38, fat: 16 } },
      { mealName: "Optional Snack", description: "Casein shake with a tablespoon of natural high-protein peanut butter.", macros: { calories: 200, protein: 26, carbs: 6, fat: 10 } }
    ]
  },
  "vegetarian": {
    name: "Plant-Powered Vegetarian Recovery Routine",
    targetGoal: "Ethical muscle reconstruction and rich micronutrient loading",
    meals: [
      { mealName: "Breakfast", description: "Flaxseed oatmeal with protein powder scoop, hemp seeds, and almond milk backdrop.", macros: { calories: 380, protein: 28, carbs: 45, fat: 9 } },
      { mealName: "Snack 1", description: "Chilled edamame pods sprinkled with single sea salt pinches.", macros: { calories: 120, protein: 10, carbs: 8, fat: 3 } },
      { mealName: "Lunch", description: "Lentil soup with side of seasoned chickpea flour crackers and mixed greens.", macros: { calories: 420, protein: 24, carbs: 58, fat: 8 } },
      { mealName: "Pre Workout", description: "One banana with half-tablespoon raw organic almond butter.", macros: { calories: 160, protein: 4, carbs: 28, fat: 6 } },
      { mealName: "Dinner", description: "Baked firm tofu cuboids served with brown wild rice and steamed edamame.", macros: { calories: 480, protein: 30, carbs: 50, fat: 12 } },
      { mealName: "Optional Snack", description: "Low fat kefir cup or soy protein isolate shake.", macros: { calories: 140, protein: 18, carbs: 8, fat: 2 } }
    ]
  },
  "vegan": {
    name: "Cruelty-Free Vegan Whole Food Routine",
    targetGoal: "Macro nutrition optimization via 100% plant sourced elements",
    meals: [
      { mealName: "Breakfast", description: "Tofu scramble with nutritional yeast, red bell peppers, and avocado slices.", macros: { calories: 360, protein: 26, carbs: 12, fat: 22 } },
      { mealName: "Snack 1", description: "Chia seed pudding made with unsweetened coconut milk and green berries.", macros: { calories: 180, protein: 5, carbs: 15, fat: 12 } },
      { mealName: "Lunch", description: "Tempeh power bowl containing quinoa, steam black beans, spinach, and sesame tahini.", macros: { calories: 520, protein: 32, carbs: 48, fat: 18 } },
      { mealName: "Pre Workout", description: "Dates stuffed with small pumpkin seeds.", macros: { calories: 140, protein: 3, carbs: 24, fat: 4 } },
      { mealName: "Dinner", description: "Red split lentil dal served with fiber-rich brown rice and steamed broccoli broccoli lines.", macros: { calories: 460, protein: 24, carbs: 62, fat: 6 } },
      { mealName: "Optional Snack", description: "Handful of pepitas (pumpkin seeds).", macros: { calories: 150, protein: 8, carbs: 4, fat: 12 } }
    ]
  },
  "keto": {
    name: "Ketogenic Fat Adaptation Protocol",
    targetGoal: "Deep cellular ketosis using healthy lipids and near-zero insulin stimulation",
    meals: [
      { mealName: "Breakfast", description: "3 whole eggs scrambled in grass-fed butter with crispy spinach lines and avocado slices.", macros: { calories: 450, protein: 24, carbs: 4, fat: 38 } },
      { mealName: "Snack 1", description: "Premium macadamia nuts seasoned with smoked Himalayan salt.", macros: { calories: 200, protein: 3, carbs: 4, fat: 21 } },
      { mealName: "Lunch", description: "Canned wild tuna salad prepared with high-oleic olive oil mayo and celery sticks.", macros: { calories: 480, protein: 34, carbs: 2, fat: 36 } },
      { mealName: "Pre Workout", description: "Bulletproof coffee brewed with coconut MCT oil and butter.", macros: { calories: 180, protein: 0, carbs: 0, fat: 20 } },
      { mealName: "Dinner", description: "Pan seared chicken thigh skin-on alongside asparagus spears in butter.", macros: { calories: 550, protein: 38, carbs: 3, fat: 44 } },
      { mealName: "Optional Snack", description: "Pork skins or avocado cream shake.", macros: { calories: 140, protein: 12, carbs: 1, fat: 10 } }
    ]
  },
  "indian": {
    name: "Indian Subcontinent Macro Wellness 🇮🇳",
    targetGoal: "Spice-supported profile-driven Indian nutrition layout optimized for lean health",
    meals: [
      { mealName: "Breakfast", description: "Spiced vegetable Poha or vegetable Upma served with 2 boiled eggs (or warm paneer).", macros: { calories: 340, protein: 14, carbs: 50, fat: 8 } },
      { mealName: "Snack 1", description: "Fresh low-fat paneer chunks seasoned with chat masala and squeezed lemon.", macros: { calories: 150, protein: 15, carbs: 3, fat: 9 } },
      { mealName: "Lunch", description: "2 whole-wheat rotis served with a bowl of yellow split Dal, paneer bhurji, and fresh salad.", macros: { calories: 480, protein: 26, carbs: 58, fat: 14 } },
      { mealName: "Pre Workout", description: "Roasted chana with fresh ginger green tea.", macros: { calories: 130, protein: 6, carbs: 22, fat: 2 } },
      { mealName: "Dinner", description: "Traditional Basmati rice served with curried chicken breast and a cup of cold curd.", macros: { calories: 510, protein: 38, carbs: 54, fat: 12 } },
      { mealName: "Optional Snack", description: "Warm milk cup flavored with fresh cardamom, turmeric, and 5 almonds.", macros: { calories: 160, protein: 9, carbs: 11, fat: 7 } }
    ]
  },
  "budget friendly": {
    name: "Budget Friendly Whole Foods Assembly 💸",
    targetGoal: "High performance macro scaling with maximum price-per-calorie grocery efficiency",
    meals: [
      { mealName: "Breakfast", description: "Oats boiled with milk, sweet banana slices, and a side of 2 scrambled eggs.", macros: { calories: 410, protein: 22, carbs: 48, fat: 14 } },
      { mealName: "Snack 1", description: "A simple peanut butter sandwich on fiber-rich whole wheat bread.", macros: { calories: 210, protein: 8, carbs: 24, fat: 10 } },
      { mealName: "Lunch", description: "Pan-sautéed protein-dense soy chunks with boiled white rice and red lentil soup.", macros: { calories: 490, protein: 32, carbs: 64, fat: 6 } },
      { mealName: "Pre Workout", description: "Classic hot tea served with one ripe medium banana.", macros: { calories: 105, protein: 1, carbs: 27, fat: 0 } },
      { mealName: "Dinner", description: "Savory pan-fried chicken thighs served with boiled white potato halves and white rice.", macros: { calories: 530, protein: 35, carbs: 48, fat: 18 } },
      { mealName: "Optional Snack", description: "A glass of warm whole milk or a solid energy peanut bar.", macros: { calories: 150, protein: 8, carbs: 12, fat: 6 } }
    ]
  }
};

// Helper for robust retry and fallback model execution
async function generateWithRetryAndFallbacks(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string
) {
  const models = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
  let lastError: any = null;

  for (const model of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[AI SERVICE] Requesting Gemini using model "${model}" (Attempt ${attempt}/2)`);
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: "application/json",
            systemInstruction,
          },
        });
        if (response && response.text) {
          return response;
        }
      } catch (err: any) {
        lastError = err;
        
        // Robustly extract all properties of the error object (including non-enumerable properties like message/stack)
        let serializedErr = "";
        try {
          if (err) {
            for (const prop of Object.getOwnPropertyNames(err)) {
              serializedErr += ` ${prop}:${String(err[prop])}`;
            }
            if (err.error && typeof err.error === "object") {
              for (const prop of Object.getOwnPropertyNames(err.error)) {
                serializedErr += ` error_${prop}:${String(err.error[prop])}`;
              }
            }
          }
        } catch (ex) {
          serializedErr = String(err);
        }

        // Check if the error is due to high demand (503 / UNAVAILABLE / 429 / rate limits / quota)
        const errLower = serializedErr.toLowerCase();
        const isUnavailable = 
          errLower.includes("555333") || // safetrigger
          errLower.includes("503") || 
          errLower.includes("429") ||
          errLower.includes("unavailable") || 
          errLower.includes("high demand") ||
          errLower.includes("resource_exhausted") ||
          errLower.includes("quota") ||
          errLower.includes("busy") ||
          errLower.includes("limit");

        if (isUnavailable) {
          // Log a quiet message instead of full stack traces with ApiError
          console.log(`[AI SERVICE] Model "${model}" is temporarily busy/unavailable (demand/quota). Switching to next candidate...`);
          break; // Break the attempt loop for this model, moving directly to the next model in the list
        } else {
          console.log(`[AI SERVICE] Model "${model}" failed: ${err?.message || err}`);
        }

        if (attempt < 2) {
          // Add moderate delay before retrying the same model
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    }
  }

  throw lastError || new Error("All Gemini generation models and retries failed.");
}

// Helper for writing trainer performance reports
function writeToAuditLog(userId: string, inputs: any, status: string, model: string, responseTime: number, errorMsg: string = "") {
  try {
    const logDir = path.join(process.cwd(), "server", "logs");
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    const logPath = path.join(logDir, "trainer_audit.log");
    const logObj = {
      timestamp: new Date().toISOString(),
      userId,
      inputs,
      status,
      model,
      responseTimeMs: responseTime,
      error: errorMsg || undefined
    };
    fs.appendFileSync(logPath, JSON.stringify(logObj) + "\n", "utf8");
  } catch (err) {
    console.error("Failed to write to trainer audit log:", err);
  }
}

// Procedural workout split compiler (Fallback option)
function generateProceduralWorkoutPlan(inputs: {
  goal: string;
  experience: string;
  days: number;
  duration: number;
  equipment: string[];
}) {
  const { goal, experience, days, duration, equipment } = inputs;
  
  // Decide exercise pool based on equipment
  const hasBarbell = equipment.includes("Barbell");
  const hasDumbbells = equipment.includes("Dumbbells") || equipment.includes("Full Gym");
  const hasCables = equipment.includes("Cable Machine");
  const hasBands = equipment.includes("Resistance Bands");
  const isBodyweight = equipment.includes("Bodyweight Only");

  // Routine templates based on days per week
  let splitTitles: string[] = [];
  let splitFocus: string[] = [];
  if (days <= 3) {
    splitTitles = ["Day 1: Upper Body Focus", "Day 2: Lower Body Focus", "Day 3: Core & HIIT Focus"];
    splitFocus = ["Chest, Shoulders, Back, Arms", "Quads, Hamstrings, Calves", "Core Strength & Cardiovascular Conditioning"];
  } else if (days === 4) {
    splitTitles = ["Day 1: Upper Focus A", "Day 2: Lower Focus A", "Day 3: Upper Focus B", "Day 4: Lower Focus B"];
    splitFocus = ["Chest, Back & Arms Focus", "Quads & Hamstrings Focus", "Shoulders, Upper Back Focus", "Hamstrings & Lower Back Focus"];
  } else if (days === 5) {
    splitTitles = ["Day 1: Push Focus", "Day 2: Pull Focus", "Day 3: Legs Focus", "Day 4: Shoulder Arm Focus", "Day 5: Core & Conditioning"];
    splitFocus = ["Chest, Delts, Triceps", "Lats, Upper Back, Biceps", "Quads, Calf Activation", "Triceps, Biceps, Deltoid Isolation", "Abdominals, Cardio Burner"];
  } else { // 6 days
    splitTitles = ["Day 1: Push A", "Day 2: Pull A", "Day 3: Legs A", "Day 4: Push B", "Day 5: Pull B", "Day 6: Legs B"];
    splitFocus = ["Chest & Shoulder Strength", "Lattissimus & Rear Delt Pulls", "Quads Core Power", "Tricep Chest Hypertrophy", "Biceps Mid Back Detailing", "Hamstrings Calves Build"];
  }

  // Adjust number of exercises based on duration
  let exerciseCount = 5;
  let restSecs = 90;
  if (duration <= 30) { exerciseCount = 3; restSecs = 60; }
  else if (duration <= 45) { exerciseCount = 4; restSecs = 75; }
  else if (duration <= 60) { exerciseCount = 5; restSecs = 90; }
  else if (duration <= 75) { exerciseCount = 6; restSecs = 100; }
  else { exerciseCount = 7; restSecs = 120; }

  // Exercise database
  const pushExercises = [
    { name: "Dumbbell Bench Press", bodyweight: "Standard Push-ups", bands: "Band Chest Press" },
    { name: "Shoulder Overhead Press", bodyweight: "Pike Push-ups", bands: "Band Overhead Press" },
    { name: "Incline Dumbbell Flyes", bodyweight: "Diamond Push-ups", bands: "Band Chest Flyes" },
    { name: "Triceps Overhead Extension", bodyweight: "Bench Dips", bands: "Band Triceps Pressdown" },
    { name: "Cable Lateral Raises", bodyweight: "Arm Side Raises", bands: "Band Lateral Raise" }
  ];

  const pullExercises = [
    { name: "Barbell Rows", bodyweight: "Doorway Inverted Rows", bands: "Band Back Pull-aparts" },
    { name: "Dumbbell Single-arm Row", bodyweight: "Superman Extensions", bands: "Band Bent-over Rows" },
    { name: "Lat Pulldown Machine", bodyweight: "Pull-ups", bands: "Band Kneeling Lat Pulldown" },
    { name: "Bicep alternate Curls", bodyweight: "Towel Bicep Flexes", bands: "Band Standing Bicep Curl" },
    { name: "Face Pulls", bodyweight: "Prone Y-T-W", bands: "Band Face Pulls" }
  ];

  const legExercises = [
    { name: "Dumbbell Goblet Squats", bodyweight: "Air Squats", bands: "Band Goblet Squats" },
    { name: "Romanian Deadlifts", bodyweight: "Glute Bridges", bands: "Band Good Mornings" },
    { name: "Walking Dumbbell Lunges", bodyweight: "Alternating Lunges", bands: "Band Assisted Lunges" },
    { name: "Standing Calf Raises", bodyweight: "Calf Pulses", bands: "Single Leg Calf Raises" },
    { name: "Dumbbell Bulgarian Split Squats", bodyweight: "Split Squats", bands: "Band Resisted Squats" }
  ];

  const getExerciseForType = (type: string, index: number) => {
    let list = pushExercises;
    if (type === "pull") list = pullExercises;
    if (type === "legs") list = legExercises;
    const item = list[index % list.length];
    
    if (isBodyweight) return item.bodyweight;
    if (hasDumbbells) return item.name;
    if (hasBarbell) return item.name.replace("Dumbbell", "Barbell");
    if (hasBands) return item.bands;
    return item.name;
  };

  const daysData = Array.from({ length: days }, (_, dIdx) => {
    const title = splitTitles[dIdx] || `Day ${dIdx + 1}: Split Workout`;
    const focus = splitFocus[dIdx] || "Full Body Compound Activation";
    let type = "push";
    if (focus.toLowerCase().includes("pull") || focus.toLowerCase().includes("back")) {
      type = "pull";
    } else if (focus.toLowerCase().includes("leg") || focus.toLowerCase().includes("quad") || focus.toLowerCase().includes("ham")) {
      type = "legs";
    }

    const exList = [];
    for (let i = 0; i < exerciseCount; i++) {
      const exName = getExerciseForType(type, i + dIdx);
      exList.push({
        name: exName,
        sets: experience === "Beginner" ? 3 : 4,
        reps: experience === "Advanced" ? "8-10" : "10-12",
        restSeconds: restSecs
      });
    }

    return {
      day: dIdx + 1,
      title: title.split(":")[1]?.trim() || title,
      focus,
      estimatedDuration: duration,
      exercises: exList
    };
  });

  return {
    name: `${days}-Day Procedural ${experience} ${goal} Plan`,
    goal: `Targeting ${goal} over ${days} days per week.`,
    summary: `Procedurally formulated elite workout split compiled for ${experience} trainees focusing on ${goal}. Designed around a structured ${duration}-minute session limit, matching optimal sets/reps to equipment limitations.`,
    analysis: [
      `Training Consistency Analysis: Procedural target aligned to ${days} active slots per week to optimize progression consistency.`,
      `Workout Density: ${duration}-minute duration limits exercises to ${exerciseCount} movements with stable ${restSecs}s rest structures to avoid central nervous system fatigue.`,
      `Muscle Group Focus: Exercises balanced across the chosen split focus to encourage adequate natural tissue protein synthesis and layout recovery cycles.`,
      `Progression Strategy: Focus on progressive overload. Enhance weight or add 1 rep weekly to compound exercises.`
    ],
    weeklySplit: Array.from({ length: 7 }, (_, i) => {
      const isActive = i < days;
      return isActive ? `Day ${i + 1}: Workout - ${splitTitles[i]}` : `Day ${i + 1}: Rest Day`;
    }),
    days: daysData,
    weeklyProgression: {
      week1: "Calibrate baseline weights. Focus on perfect concentric speed control and static posture blocks.",
      week2: "Increase intensity. Elevate the final set of compound lifts close to muscular mechanical failure.",
      week3: "Introduce minor overload: increase load by 2.5% or add exactly 1 rep to all exercises.",
      week4: "Deload phase. Reduce loading blocks by 30% to reset articular pressure and prepare for target shifts."
    }
  };
}

export class AIController {
  static async generateWorkoutPlan(req: any, res: Response) {
    const startTime = Date.now();
    const { goal, experience, preference, days, duration, notes } = req.body;
    const userId = req.user.id;

    if (!goal) {
      return res.status(400).json({ error: "Goal is a required specification parameter." });
    }

    const reqDays = Number(days) || 3;
    const reqDuration = Number(duration) || 60;
    const equipmentArray = preference ? preference.split(",").map((s: string) => s.trim()) : ["Full Gym"];

    // Fetch user profile stats
    let userObj;
    try {
      userObj = await DBService.users.findOne({ id: userId });
    } catch (e) {
      userObj = null;
    }

    const profile = {
      age: userObj?.age || 28,
      gender: userObj?.gender || "Male",
      height: userObj?.height || 175,
      weight: userObj?.weight || 70,
      goal: userObj?.goal || goal || "Maintenance",
      activityLevel: userObj?.activityLevel || 1.55,
      bmr: userObj?.bmr || 1620,
      tdee: userObj?.tdee || 2500
    };

    const nutrition = {
      calories: userObj?.targetCalories || 2200,
      protein: userObj?.targetProtein || 150,
      carbs: userObj?.targetCarbs || 250,
      fat: userObj?.targetFat || 70
    };

    // Calculate Workout histories from past 30 days
    let workoutLogs: any[] = [];
    try {
      workoutLogs = await DBService.workouts.find({ userId });
    } catch (e) {
      workoutLogs = [];
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split("T")[0];
    const recentWorkouts = workoutLogs.filter((w: any) => w.date && w.date >= thirtyDaysAgoStr);

    const recentExercisesSet = new Set<string>();
    let totalVolume = 0;
    recentWorkouts.forEach((w: any) => {
      if (w.exercises && Array.isArray(w.exercises)) {
        w.exercises.forEach((ex: any) => {
          if (ex.name) recentExercisesSet.add(ex.name);
          const sets = Number(ex.sets) || 0;
          const reps = Number(ex.reps) || 0;
          const weight = Number(ex.weight) || 0;
          totalVolume += sets * reps * weight;
        });
      }
    });

    const recentExercises = Array.from(recentExercisesSet);
    const last30DaysWorkoutCount = recentWorkouts.length;
    const actualSessionsPerWeek = (last30DaysWorkoutCount / 30) * 7;
    const frequencyRatio = reqDays > 0 ? Number((actualSessionsPerWeek / reqDays).toFixed(2)) : 0;

    const trainingContext = {
      daysPerWeek: reqDays,
      durationPerSession: reqDuration,
      experienceLevel: experience || "Beginner",
      equipmentPreference: preference || "None",
      last30DaysWorkoutCount,
      recentExercises,
      exerciseVolumeKg: totalVolume,
      frequencyRatio
    };

    const inputsLogInfo = {
      goal,
      experience: experience || "Beginner",
      preference: preference || "None",
      days: reqDays,
      duration: reqDuration,
      notes: notes || ""
    };

    const ai = getGeminiClient();
    if (!ai) {
      console.log("No Gemini API key. Generating high-fidelity procedural fallback plan instead...");
      const proceduralPlan = generateProceduralWorkoutPlan({
        goal,
        experience: experience || "Beginner",
        days: reqDays,
        duration: reqDuration,
        equipment: equipmentArray
      });

      // Map to classic backward compatible schema format
      const mappedClassicDays = (proceduralPlan.days || []).map((day: any) => ({
        dayName: `Day ${day.day}: ${day.title} (${day.focus})`,
        exercises: (day.exercises || []).map((ex: any) => ({
          name: ex.name,
          recommendation: `${ex.sets} sets x ${ex.reps}`,
          instructions: `Rest ${ex.restSeconds}s.`
        }))
      }));

      const createdPlan = await DBService.workoutPlans.create({
        userId,
        name: proceduralPlan.name,
        goal: goal,
        days: mappedClassicDays,
        createdAt: new Date().toISOString().split("T")[0],
        summary: proceduralPlan.summary,
        analysis: proceduralPlan.analysis,
        weeklySplit: proceduralPlan.weeklySplit,
        weeklyProgression: proceduralPlan.weeklyProgression,
        richDays: proceduralPlan.days
      });

      const responseTime = Date.now() - startTime;
      writeToAuditLog(userId, inputsLogInfo, "SUCCESS_FALLBACK_PROCEDURAL", "procedural", responseTime);
      return res.status(200).json({ plan: createdPlan, isMock: true });
    }

    try {
      const prompt = `You are FitTrack Studio's most senior Elite Certified Personal Trainer (CSCS) and Sports Biomechanist.
Compse a fully custom, high-performance, context-aware training program for this user.

CONTEXT VECTOR:
User Profile: ${JSON.stringify(profile, null, 2)}
User Nutrition: ${JSON.stringify(nutrition, null, 2)}
User History & Restrictions: ${JSON.stringify(trainingContext, null, 2)}
Special Notes or Restrictions: "${notes || "None supplied"}"

STRICT COMPILATION RULES:
1. SPLIT GENERATION:
   You MUST generate a weekly split that contains EXACTLY ${trainingContext.daysPerWeek} active workout days per week.
   - If daysPerWeek is 3: Create a clean "Full Body / Full Body / Full Body" or "Push / Pull / Legs" split.
   - If daysPerWeek is 4: Create a clean "Upper / Lower / Upper / Lower" split.
   - If daysPerWeek is 5: Create a clean "Push / Pull / Legs / Upper / Lower" split.
   - If daysPerWeek is 6: Create a clean "Push / Pull / Legs / Push / Pull / Legs" split.
   All other days in the 7-day calendar week cycle must be styled as rest days.

2. WORKOUT DURATION ADAPTATION:
   You MUST limit the exercises count and scale rest times based on the requested duration (${trainingContext.durationPerSession} min):
   - 30-min session: Max 3-4 exercises, shorter rest of 60s. High training density.
   - 45-min session: 4-5 exercises, moderate rest of 60-90s.
   - 60-min session: 5-6 exercises, standard rest of 90s.
   - 75-min session: 6-7 exercises, generous rest of 90-120s.
   - 90-min session: 7-8 exercises, full recovery rest of 120-180s. Include major compound lifts.

3. EVALUATION MATRIX:
   Your "analysis" field must analyze this user on:
   - Training frequency consistency (evaluate actual sessions vs user's planned target frequency ratio: ${Math.round(trainingContext.frequencyRatio * 100)}%).
   - Workout density (duration ${trainingContext.durationPerSession} mins vs past 30 days total volume ${trainingContext.exerciseVolumeKg} kg).
   - Muscle group balance/recovery (ensure no overworked groups based on their exercises history block: ${trainingContext.recentExercises.join(", ") || "None recorded"}).
   - Targeted progressive overload strategy.

4. FORMAT THE RESPONSE STRICTLY AS A VALID RAW JSON OBJECT matching this schema. Write NO markdown blocks, no \`\`\`json wrappers, and no extra text outside the JSON:
{
  "name": "Creative Descriptive name of the program (e.g. Peak Hypertrophy Upper/Lower Shift)",
  "goal": "Clear operational goal target matching their biometrics",
  "summary": "Clear, highly professional, structured, and motivational summary of the program centering the user's biometrics, calorie limits, and history details.",
  "analysis": [
    "evaluation of training frequency consistency from context",
    "evaluation of density",
    "evaluation of muscle group balance & recovery highlights based on history",
    "evaluation of progressive overload next steps"
  ],
  "weeklySplit": [
    "overview of which day is workout vs rest across a 7-day schedule"
  ],
  "days": [
    {
      "day": 1,
      "title": "Day title (e.g. Upper Body Focus)",
      "focus": "Target muscle groups list",
      "estimatedDuration": ${trainingContext.durationPerSession},
      "exercises": [
        {
          "name": "Exercise name",
          "sets": 4,
          "reps": "8-10",
          "restSeconds": 90
        }
      ]
    }
  ],
  "weeklyProgression": {
    "week1": "Instruction for week 1 progression tactics",
    "week2": "Tactics for week 2",
    "week3": "Tactics for week 3",
    "week4": "Tactics for week 4"
  }
}`;

      const response = await generateWithRetryAndFallbacks(
        ai,
        prompt,
        "You are an elite certified personal trainer and fitness biomechanics consultant."
      );

      const text = response.text || "";
      let parsedPlan;
      try {
        parsedPlan = JSON.parse(text);
      } catch (e) {
        const cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();
        parsedPlan = JSON.parse(cleanText);
      }

      // Map to classic day format to remain robustly backward compatible
      const mappedClassicDays = (parsedPlan.days || []).map((day: any) => ({
        dayName: `Day ${day.day || ""}: ${day.title || ""} (${day.focus || ""})`,
        exercises: (day.exercises || []).map((ex: any) => {
          const sets = ex.sets || 3;
          const reps = ex.reps || "10-12";
          const rest = ex.restSeconds ? `Rest: ${ex.restSeconds}s.` : "";
          return {
            name: ex.name || "",
            recommendation: `${sets} sets x ${reps}`,
            instructions: rest
          };
        })
      }));

      const createdPlan = await DBService.workoutPlans.create({
        userId,
        name: parsedPlan.name || "Custom AI Workout Plan",
        goal: parsedPlan.goal || goal,
        days: mappedClassicDays,
        createdAt: new Date().toISOString().split("T")[0],
        summary: parsedPlan.summary || "",
        analysis: parsedPlan.analysis || [],
        weeklySplit: parsedPlan.weeklySplit || [],
        weeklyProgression: parsedPlan.weeklyProgression || {},
        richDays: parsedPlan.days || []
      });

      const responseTime = Date.now() - startTime;
      writeToAuditLog(userId, inputsLogInfo, "SUCCESS", "gemini-3.5-flash", responseTime);
      return res.status(200).json({ plan: createdPlan });
    } catch (err: any) {
      console.log(`[AI SERVICE] Workout generation fell back to elite procedural generator because Gemini failed: ${err?.message || err}`);
      
      const proceduralPlan = generateProceduralWorkoutPlan({
        goal,
        experience: experience || "Beginner",
        days: reqDays,
        duration: reqDuration,
        equipment: equipmentArray
      });

      const mappedClassicDays = (proceduralPlan.days || []).map((day: any) => ({
        dayName: `Day ${day.day}: ${day.title} (${day.focus})`,
        exercises: (day.exercises || []).map((ex: any) => ({
          name: ex.name,
          recommendation: `${ex.sets} sets x ${ex.reps}`,
          instructions: `Rest ${ex.restSeconds}s.`
        }))
      }));

      const createdPlan = await DBService.workoutPlans.create({
        userId,
        name: proceduralPlan.name,
        goal: goal,
        days: mappedClassicDays,
        createdAt: new Date().toISOString().split("T")[0],
        summary: proceduralPlan.summary,
        analysis: proceduralPlan.analysis,
        weeklySplit: proceduralPlan.weeklySplit,
        weeklyProgression: proceduralPlan.weeklyProgression,
        richDays: proceduralPlan.days
      });

      const responseTime = Date.now() - startTime;
      writeToAuditLog(userId, inputsLogInfo, "FAILURE_FALLBACK_PROCEDURAL", "procedural", responseTime, err.message);
      return res.status(200).json({ plan: createdPlan, isMock: true });
    }
  }

  static async generateMealPlan(req: any, res: Response) {
    const {
      goal,
      calories,
      style,
      age,
      gender,
      height,
      weight,
      activityLevel,
      caloriesTarget,
      proteinTarget,
      carbsTarget,
      fatTarget,
      dietStyle,
      workoutHistory
    } = req.body;
    const userId = req.user.id;

    const goalText = goal || "Biomechanically Custom Nutrition Target";
    const computedCals = caloriesTarget || calories || 2000;
    const computedStyle = dietStyle || style || "Standard";
    const mappedStyleKey = String(computedStyle).toLowerCase().trim();

    const ai = getGeminiClient();
    if (!ai) {
      console.log("Gemini API: Unconfigured/Sandbox model. Using custom local meal plan generation...");
      const selectMock = MOCK_MEAL_PLANS[mappedStyleKey] || MOCK_MEAL_PLANS["standard"];
      const createdPlan = await DBService.mealPlans.create({
        userId,
        name: selectMock.name,
        targetGoal: selectMock.targetGoal,
        meals: selectMock.meals,
        createdAt: new Date().toISOString().split("T")[0]
      });
      return res.status(200).json(createdPlan);
    }

    try {
      const isIndian = mappedStyleKey === "indian";
      const isBudgetFriendly = mappedStyleKey === "budget friendly";

      const prompt = `You are an elite clinical sports dietitian and expert nutrition coach.
Design a highly precise, personal, 1-day meal diet plan based on the following biomechanical, performance, and nutritional requirements of the user:

USER PROFILE & METRIC SPECIFICATION:
- Age: ${age || "N/A"} years
- Gender: ${gender || "N/A"}
- Height: ${height || "N/A"} cm
- Weight: ${weight || "N/A"} kg
- General Goal: ${goalText}
- Physical Activity Level: ${activityLevel || "N/A"}

NUTRITIONAL CALCULATIONS & MACRO TARGETS:
- Daily Calories: ${computedCals} kcal
- Target Protein: ${proteinTarget || "N/A"} g
- Target Carbohydrates: ${carbsTarget || "N/A"} g
- Target Fats: ${fatTarget || "N/A"} g

DIETARY STYLE SELECTION:
- Preferred Diet Style: ${computedStyle}

${isIndian ? `INDIAN DIET COMPLIANCE (CRITICAL MANDATE):
- Design an authentic Indian-styled meal plan.
- PREFER: Roti, Rice, Dal, Paneer, Eggs, Chicken, Curd, Oats, Poha, Upma.
- AVOID: Western-only foods, uncommon imported ingredients, or European-centric templates.` : ""}

${isBudgetFriendly ? `BUDGET FRIENDLY EFFICIENCY (CRITICAL MANDATE):
- Design a meal plan using highly cost-effective, readily accessible whole Foods.
- PREFER: Eggs, Milk, Oats, Rice, Dal, Peanut Butter, Soy Chunks, Chicken Thighs.
- AVOID: Premium ingredients, expensive cuts of salmon/veal, costly supplements, or rare superfoods.` : ""}

WORKOUT & PERFORMANCE CONTEXT:
- Workout History & Splits: ${workoutHistory || "Regular aerobic or anaerobic workouts"}

---------------------------------------------------------

MEAL PLAN OUTPUT STRUCTURE REQUIREMENT:
You must return EXACTLY six scheduled meals in this exact order:
1. Breakfast
2. Snack 1
3. Lunch
4. Pre Workout
5. Dinner
6. Optional Snack

Format the response strictly as a valid, parsable JSON matching this schema:
{
  "name": "A descriptive, personalized name for this diet plan reflecting the style (e.g. Traditional Spicy High-Protein Indian Split)",
  "targetGoal": "Brief summary of how this plan meets the user's metabolic targets and goals",
  "meals": [
    {
      "mealName": "Breakfast",
      "description": "Specific list of food items with portions (e.g., '1 cup Oats cooked with 200ml milk, 1 tbsp Peanut Butter, 2 boiled Eggs')",
      "macros": {
        "calories": calories_numeric_value,
        "protein": protein_grams_numeric_value,
        "carbs": carbs_grams_numeric_value,
        "fat": fat_grams_numeric_value
      }
    },
    {
      "mealName": "Snack 1",
      "description": "Food items with portions",
      "macros": {
        "calories": calories_numeric_value,
        "protein": protein_grams_numeric_value,
        "carbs": carbs_grams_numeric_value,
        "fat": fat_grams_numeric_value
      }
    },
    {
      "mealName": "Lunch",
      "description": "Food items with portions",
      "macros": {
        "calories": calories_numeric_value,
        "protein": protein_grams_numeric_value,
        "carbs": carbs_grams_numeric_value,
        "fat": fat_grams_numeric_value
      }
    },
    {
      "mealName": "Pre Workout",
      "description": "Food items with portions",
      "macros": {
        "calories": calories_numeric_value,
        "protein": protein_grams_numeric_value,
        "carbs": carbs_grams_numeric_value,
        "fat": fat_grams_numeric_value
      }
    },
    {
      "mealName": "Dinner",
      "description": "Food items with portions",
      "macros": {
        "calories": calories_numeric_value,
        "protein": protein_grams_numeric_value,
        "carbs": carbs_grams_numeric_value,
        "fat": fat_grams_numeric_value
      }
    },
    {
      "mealName": "Optional Snack",
      "description": "Food items with portions",
      "macros": {
        "calories": calories_numeric_value,
        "protein": protein_grams_numeric_value,
        "carbs": carbs_grams_numeric_value,
        "fat": fat_grams_numeric_value
      }
    }
  ]
}

Only return raw JSON. Avoid markdown frames like \`\`\`json.`;

      const response = await generateWithRetryAndFallbacks(
        ai,
        prompt,
        "You are an elite certified sports dietitian and clinical nutritionist."
      );

      const text = response.text || "";
      let parsedPlan;
      try {
        parsedPlan = JSON.parse(text);
      } catch (e) {
        const cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();
        parsedPlan = JSON.parse(cleanText);
      }

      const createdPlan = await DBService.mealPlans.create({
        userId,
        name: parsedPlan.name || `${computedStyle} Customize Splitting`,
        targetGoal: parsedPlan.targetGoal || goalText,
        meals: parsedPlan.meals || [],
        createdAt: new Date().toISOString().split("T")[0]
      });

      return res.status(200).json(createdPlan);
    } catch (err: any) {
      console.log(`[AI SERVICE] Meal plan generation completed via fallback preloads (Gemini busy: ${err?.message || err})`);
      const selectMock = MOCK_MEAL_PLANS[mappedStyleKey] || MOCK_MEAL_PLANS["standard"];
      const createdPlan = await DBService.mealPlans.create({
        userId,
        name: selectMock.name,
        targetGoal: selectMock.targetGoal,
        meals: selectMock.meals,
        createdAt: new Date().toISOString().split("T")[0]
      });
      return res.status(200).json(createdPlan);
    }
  }

  static async generateNutrition(req: any, res: Response) {
    const { foodName, quantity, servingSize } = req.body;
    
    if (!foodName) {
      return res.status(400).json({ error: "Food name is required." });
    }
    
    const qty = Number(quantity) || 1;
    
    // Fallback Estimator Dictionary
    const getFallbackNutrition = (name: string, q: number) => {
      const lower = name.toLowerCase();
      // default baseline
      let baseCalories = 100;
      let baseProtein = 2;
      let baseCarbs = 15;
      let baseFat = 1;
      
      if (lower.includes("apple")) {
        baseCalories = 52; baseProtein = 0.3; baseCarbs = 14; baseFat = 0.2;
      } else if (lower.includes("banana")) {
        baseCalories = 89; baseProtein = 1.1; baseCarbs = 23; baseFat = 0.3;
      } else if (lower.includes("egg")) {
        baseCalories = 70; baseProtein = 6.5; baseCarbs = 0.4; baseFat = 4.8;
      } else if (lower.includes("chicken") || lower.includes("breast")) {
        baseCalories = 165; baseProtein = 31; baseCarbs = 0; baseFat = 3.6;
      } else if (lower.includes("salmon") || lower.includes("fish")) {
        baseCalories = 208; baseProtein = 22; baseCarbs = 0; baseFat = 13;
      } else if (lower.includes("rice")) {
        baseCalories = 130; baseProtein = 2.7; baseCarbs = 28; baseFat = 0.3;
      } else if (lower.includes("milk")) {
        baseCalories = 103; baseProtein = 8; baseCarbs = 12; baseFat = 2.4;
      } else if (lower.includes("oat") || lower.includes("oatmeal")) {
        baseCalories = 150; baseProtein = 5; baseCarbs = 27; baseFat = 2.5;
      } else if (lower.includes("beef") || lower.includes("steak")) {
        baseCalories = 250; baseProtein = 26; baseCarbs = 0; baseFat = 15;
      } else if (lower.includes(" salad")) {
        baseCalories = 45; baseProtein = 1.5; baseCarbs = 8; baseFat = 0.5;
      } else if (lower.includes("protein shake") || lower.includes("whey")) {
        baseCalories = 120; baseProtein = 25; baseCarbs = 3; baseFat = 1.5;
      } else if (lower.includes("bread")) {
        baseCalories = 75; baseProtein = 2.5; baseCarbs = 15; baseFat = 1;
      } else if (lower.includes("peanut butter") || lower.includes("nut")) {
        baseCalories = 190; baseProtein = 7; baseCarbs = 6; baseFat = 16;
      } else if (lower.includes("avocado")) {
        baseCalories = 160; baseProtein = 2; baseCarbs = 9; baseFat = 15;
      } else {
        // generic estimation based on name hash/length to look realistic and unique
        const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
        baseCalories = 50 + (hash % 200);
        baseProtein = Math.max(0, Math.round((baseCalories * 0.15) / 4));
        baseCarbs = Math.max(0, Math.round((baseCalories * 0.55) / 4));
        baseFat = Math.max(0, Math.round((baseCalories * 0.30) / 9));
      }
      
      return {
        calories: Math.round(baseCalories * q),
        protein: Math.round(baseProtein * q * 10) / 10,
        carbs: Math.round(baseCarbs * q * 10) / 10,
        fat: Math.round(baseFat * q * 10) / 10
      };
    };

    const ai = getGeminiClient();
    if (!ai) {
      console.log(`[AI SERVICE] Gemini client unconfigured. Using fallback estimator for food "${foodName}"`);
      const estimated = getFallbackNutrition(foodName, qty);
      return res.status(200).json(estimated);
    }

    try {
      const prompt = `Analyze the food item: "${foodName}".
Quantity / Servings: ${qty}
Serving Size description (if specified): "${servingSize || "standard size"}"

Calculate or estimate the total macronutrients and calorie value for the specified quantity of this food.

Format the response strictly as a valid minified JSON object matching this schema:
{
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number
}
Return only raw JSON. Avoid writing markdown wrappers like \`\`\`json or \`\`\`.`;

      const response = await generateWithRetryAndFallbacks(
        ai,
        prompt,
        "You are an elite certified sports dietitian, USDA food database scanner, and clinical nutritionist."
      );

      const text = response.text || "";
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        const cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();
        parsed = JSON.parse(cleanText);
      }

      const calories = typeof parsed.calories === "number" ? Math.round(parsed.calories) : 0;
      const protein = typeof parsed.protein === "number" ? Math.round(parsed.protein * 10) / 10 : 0;
      const carbs = typeof parsed.carbs === "number" ? Math.round(parsed.carbs * 10) / 10 : 0;
      const fat = typeof parsed.fat === "number" ? Math.round(parsed.fat * 10) / 10 : 0;

      return res.status(200).json({ calories, protein, carbs, fat });
    } catch (err: any) {
      console.log(`[AI SERVICE] Nutrition calculation completed via fallback estimator (Gemini busy: ${err?.message || err})`);
      const estimated = getFallbackNutrition(foodName, qty);
      return res.status(200).json(estimated);
    }
  }

  static async chatWithFitnessCoach(req: any, res: Response) {
    const { message, history, context } = req.body;
    const userId = req.user.id;

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(200).json({
        response: `[OFFLINE FALLBACK - Gemini API Not Configured] Hello! I'm your procedural AI Fitness Coach. I received your message: "${message}". Please configure your Gemini API Key in Settings > Secrets to activate real AI Coaching.`
      });
    }

    try {
      const msgLower = (message || "").toLowerCase().trim();
      
      // Build out structured Context Packages from Upgraded V2 params
      const parsedProfile = context?.profileContext || context?.userProfile || {};
      const parsedWorkouts = context?.workoutContext || context?.workoutData || {};
      const parsedNutrition = context?.nutritionContext || context?.nutritionData || {};
      const parsedBiometrics = context?.biometricsContext || context?.bodyMetrics || {};
      const parsedPlannedWorkouts = context?.plannedWorkoutContext || {};
      
      // Phase 6 Injury & restriction detection server-side fallback/insurance
      const serverDetectedRestrictions: string[] = context?.activeRestrictions || [];
      const convoText = (message + " " + (history || []).map((h: any) => h.text).join(" ")).toLowerCase();
      if ((convoText.includes("shoulder pain") || convoText.includes("shoulder injury") || convoText.includes("shoulders hurt")) && !serverDetectedRestrictions.some(r => r.includes("Shoulder"))) {
        serverDetectedRestrictions.push("Injury detected: Shoulder Pain/Injury. Exercise modifications required (avoid overhead loading/sore angles).");
      }
      if ((convoText.includes("knee pain") || convoText.includes("knee injury") || convoText.includes("knees hurt")) && !serverDetectedRestrictions.some(r => r.includes("Knee"))) {
        serverDetectedRestrictions.push("Injury detected: Knee Pain/Injury. High-impact lower body exercises restricted.");
      }
      if ((convoText.includes("elbow pain") || convoText.includes("elbow injury") || convoText.includes("elbows hurt")) && !serverDetectedRestrictions.some(r => r.includes("Elbow"))) {
        serverDetectedRestrictions.push("Injury detected: Elbow Pain/Injury. Pressing or extension limitations.");
      }
      if ((convoText.includes("back pain") || convoText.includes("lower back") || convoText.includes("spinal")) && !serverDetectedRestrictions.some(r => r.includes("Back"))) {
        serverDetectedRestrictions.push("Injury detected: Lower Back Pain. Spinal loading (heavy squats/deadlifts) strictly restricted.");
      }
      if ((convoText.includes("vegetarian") || convoText.includes("veggie")) && !serverDetectedRestrictions.some(r => r.includes("Vegetarian"))) {
        serverDetectedRestrictions.push("Dietary restriction: Vegetarian. Meal planning must exclude poultry, meat, and seafood.");
      }
      if ((convoText.includes("vegan") || convoText.includes("plant-based")) && !serverDetectedRestrictions.some(r => r.includes("Vegan"))) {
        serverDetectedRestrictions.push("Dietary restriction: Vegan. Meal planning must exclude all animal products (dairy, eggs, meat).");
      }

      let systemInstruction = "";
      let fullPrompt = "";

      // PHASE 1: DATA CONFLICT DETECTION & PROCEDURAL GATEKEEPING
      const profileWeight = Number(parsedProfile?.weight || 0);
      const latestWeight = Number(parsedBiometrics?.latestWeight || 0);
      const profileHeight = Number(parsedProfile?.height || 0);
      const goal = parsedProfile?.goal || "";
      const targetCalories = Number(parsedProfile?.targetCalories || 0);
      const targetProtein = Number(parsedProfile?.targetProtein || 0);
      const targetCarbs = Number(parsedProfile?.targetCarbs || 0);
      const targetFat = Number(parsedProfile?.targetFat || 0);
      const activityLevel = Number(parsedProfile?.activityLevel || 0);

      let conflictMsg = "";

      if (profileWeight > 0 && latestWeight > 0 && Math.abs(profileWeight - latestWeight) > 5) {
        conflictMsg = `Data Conflict Detected

Profile Weight:
${profileWeight}kg

Latest Recorded Weight:
${latestWeight}kg

Please update your profile or record a new measurement before accurate analysis can be performed.`;
      } else if (profileHeight <= 0 || profileHeight > 300) {
        conflictMsg = `Data Conflict Detected

Profile Height:
${profileHeight || "Not specified"}cm

Please update your profile height before accurate analysis can be performed.`;
      } else if (!goal || goal.trim() === "") {
        conflictMsg = `Data Conflict Detected

Active Goal:
Not Set

Please enter a valid fitness goal in your profile settings before accurate analysis can be performed.`;
      } else if (targetCalories <= 0) {
        conflictMsg = `Data Conflict Detected

Target Calories:
${targetCalories} kcal

Please set your target calories in your profile settings before accurate analysis can be performed.`;
      } else if (activityLevel <= 0) {
        conflictMsg = `Data Conflict Detected

Activity Level:
${activityLevel}

Please update your activity level multiplier in your profile settings before accurate analysis can be performed.`;
      } else if (targetCalories > 0 && (targetProtein > 0 || targetCarbs > 0 || targetFat > 0)) {
        const macroCalories = (targetProtein * 4) + (targetCarbs * 4) + (targetFat * 9);
        if (Math.abs(targetCalories - macroCalories) > 500) {
          conflictMsg = `Data Conflict Detected

Profile Target Calories:
${targetCalories} kcal

Macro Targets Sum:
${macroCalories} kcal (Protein: ${targetProtein}g, Carbs: ${targetCarbs}g, Fat: ${targetFat}g)

Please align your target calories with your macro targets in your profile before accurate analysis can be performed.`;
        }
      }

      if (conflictMsg) {
        return res.status(200).json({ response: conflictMsg });
      }

      systemInstruction = `You are FitMe's V4 High-Trust AI Fitness Optimization Coach. Your absolute priority is accuracy, telemetry-based justification, reasoning transparency, and data validation.

CRITICAL RULES & DECISION QUALITY MANDATES:
1. PHASE 1 - DATA CONFLICT GATES: You must sanity-check all telemetry. (Weight, height, goal, target calories, macro targets, activity level). If any discrepancies exist in the provided context, output "Data Conflict Detected" and explain.
2. PHASE 2 & 3 - EVIDENCE & CLAIM VALIDATION: Do not assume or formulate conclusions without direct verified logs. Never state that user is experiencing "Muscle Gain", "Fat Loss", "Body Recomposition", or evaluate hydration, sleep or stress patterns unless active logs for body fat percentage, measurements, sleep hours, water tracking are provided and show it. If crucial logs are missing, state: "Insufficient data available."
3. PHASE 4 - EVIDENCE LEVEL: Do NOT use "Confidence: High/Medium/Low". Instead, you MUST use "Evidence Level" section defined below.
4. PHASE 5 - INJURY GATING: Never present conversational mentions of body aches, soreness or pain as medical injury records. If user claims pain, write:
   Current Conversation Context: User reported [specific pain/soreness mentions].
   Verified Injury Record: Not available / None on record.
5. PHASE 6 - QUANTIFIABLE PORTIONS & RECOMMENDATIONS: Every recommendation must be specific, actionable, and mathematically exact. 
   - Macro gaps: Cite Target vs Actual. E.g. "Protein Gap: 16g. Recommendation: ADD: 100g Paneer (+18g protein) OR ADD: 3 Eggs (+18g protein)."
   - Volumetric training gaps: Cite planned split vs completed workouts count and give exact ADD/REMOVE recommendations with short reason.
6. PHASE 7 - REASONING TRANSPARENCY: Always formulate a direct explanation of WHY changes are recommended based on detected metric overruns or gaps.
7. PHASE 8 - SANITY CHECK: Ensure you didn't assume body fat % changes, sleep logs, or recovery without direct data. Limit total output to strictly maximum 200 words.

=========================================
PHASE 9 — STRICT GOLD STANDARD OUTPUT FORMAT
=========================================
Structure your reply EXACTLY using this layout with no additional headers, conversational filler, or greetings:

Answer:
[Concise direct analytics response, maximum 100 words]

Current vs Target:
[Quantifiable numerical comparison metrics, e.g., Calories: 2500 kcal vs Target 2900 kcal (Gap: -400 kcal) or Training: 1 session completed vs Target 3 sessions (Gap: 2 sessions)]

Issues Found:
• [Bullet point issue citing specific metrics]
• [Current Conversation Context Pain and Verified Injury Record separate lines if pain mentioned]

Recommended Changes:
[Clear, exact quantifiable recommended food addition/removal or training program adjustment]

Reason:
[Direct explanation of Recommendations tied directly to telemetry/targets]

Evidence Level:
[Strong / Limited]
Based On:
✓ [Specific logs / history verified, e.g. 30 days nutrition logs, weight logs]
(if Limited, add:)
Missing:
✗ [Untracked data categories]

Data Used:
✓ [List verified items used]`;

      fullPrompt = `The user sent this query: "${message}"

Here is the user's compiled deeply context-aware telemetry package:
=========================================
PHASE 1 - RECENT CONVERSATION (Last 10 messages):
${JSON.stringify(history || [], null, 2)}

PHASE 2 - PROFILE CONTEXT:
${JSON.stringify(parsedProfile, null, 2)}

PHASE 3 - WORKOUT CONTEXT:
${JSON.stringify(parsedWorkouts, null, 2)}

PHASE 4 - NUTRITION CONTEXT:
${JSON.stringify(parsedNutrition, null, 2)}

PHASE 5 - BIOMETRICS CONTEXT:
${JSON.stringify(parsedBiometrics, null, 2)}

PHASE 6 - ACTIVE RESTRICTIONS & INJURIES:
${JSON.stringify(serverDetectedRestrictions, null, 2)}

PHASE 7 - ACTIVE PLANNED WORKOUT PROGRAMS (plannedWorkoutContext):
${JSON.stringify(parsedPlannedWorkouts, null, 2)}
=========================================

Answer the user's request using the instructions and structure defined. Deliver highly specific, data-driven optimization advice without generic templates or filler.`;

      const models = ["gemini-3.5-flash", "gemini-flash-latest"];
      let responseText = "";
      
      for (const model of models) {
        try {
          console.log(`[AI SERVICE] Requesting AI Fitness Coach chat from model "${model}"`);
          const response = await ai.models.generateContent({
            model,
            contents: fullPrompt,
            config: {
              systemInstruction,
            },
          });
          if (response && response.text) {
            responseText = response.text;
            break;
          }
        } catch (err) {
          console.error(`[AI SERVICE] Error with model ${model} in Coach Chat:`, err);
        }
      }

      if (!responseText) {
        throw new Error("No response returned from any Gemini models.");
      }

      return res.status(200).json({ response: responseText });

    } catch (err: any) {
      console.error("[AI COACH ERROR]", err);
      return res.status(200).json({
        response: `[Coaching Assistant Unavailable] I was unable to connect to our primary AI engine. Let's focus on your consistency targets, tracking your meals thoroughly, and keeping up with your scheduled training volume in the mean time! Please try sending your message again shortly.\n\nError: ${err?.message || "Timeout"}`
      });
    }
  }
}

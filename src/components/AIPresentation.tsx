import React, { useState, useEffect } from "react";
import { WorkoutPlan, MealPlan, UserProfile, WorkoutLog, FoodLog, UserStreak, BodyMeasurement } from "../types";
import { api } from "../services/api";
import { calculateBiometrics } from "../utils/biometrics";
import { Sparkles, Trash2, Calendar, Dumbbell, Apple, Clock, Flame, ChevronRight, Activity, Edit2, Loader2, Plus, Check } from "lucide-react";
import { ConfirmModal } from "./ConfirmModal";
import AICoachSection from "./AICoachSection";

interface AIPresentationProps {
  user: UserProfile;
  workoutPlans: WorkoutPlan[];
  mealPlans: MealPlan[];
  workoutLogs: WorkoutLog[];
  foodLogs?: FoodLog[];
  streak?: UserStreak;
  measurements?: BodyMeasurement[];
  onRefresh: () => void;
  onImportWorkout?: (workoutData: any) => void;
}

export const AIPresentation: React.FC<AIPresentationProps> = ({ user, workoutPlans, mealPlans, workoutLogs = [], foodLogs = [], streak, measurements = [], onRefresh, onImportWorkout }) => {
  // WORKOUT AI ARGS
  const [workoutGoal, setWorkoutGoal] = useState("Gain Lean Muscle");
  const [workoutExp, setWorkoutExp] = useState("Intermediate");
  const [workoutPref, setWorkoutPref] = useState("Full Gym barbells and dumbbells");
  const [workoutDays, setWorkoutDays] = useState("3");
  const [workoutDuration, setWorkoutDuration] = useState("60");
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [selectedImportDay, setSelectedImportDay] = useState<Record<string, number>>({});

  // MEAL AI ARGS
  const [mealGoal, setMealGoal] = useState("Lean body fat shredding");
  const [dietStyle, setDietStyle] = useState<string>(() => {
    return localStorage.getItem("fittrack_preferred_diet_style") || "Standard";
  });

  // CLIENT PROFILE ENGINE CALCULATIONS
  const computedEngine = calculateBiometrics({
    weight: user.weight,
    height: user.height,
    age: user.age,
    gender: user.gender,
    goal: user.goal,
    activityLevel: user.activityLevel || 1.55
  });

  const userBmr = user.bmr || computedEngine.bmr;
  const userTdee = user.tdee || computedEngine.tdee;
  const targetCalories = user.targetCalories || computedEngine.targetCalories;
  const targetProtein = user.targetProtein || computedEngine.targetProtein;
  const targetFat = user.targetFat || computedEngine.targetFat;
  const targetCarbs = user.targetCarbs || computedEngine.targetCarbs;

  const goalDiffCal = targetCalories - userTdee;
  const goalAdjustment = goalDiffCal > 0 ? `+${goalDiffCal}` : `${goalDiffCal}`;

  const [activeTab, setActiveTab ] = useState<"workout" | "meal" | "coach">(() => {
    const saved = localStorage.getItem("fittrack_ai_advice_active_tab");
    if (saved === "workout" || saved === "meal" || saved === "coach") {
      return saved;
    }
    return "coach";
  });
  
  const handleTabChange = (tab: "workout" | "meal" | "coach") => {
    setActiveTab(tab);
    localStorage.setItem("fittrack_ai_advice_active_tab", tab);
    setError("");
    setSuccess("");
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [thinkingText, setThinkingText] = useState("");

  useEffect(() => {
    if (!loading) {
      setThinkingText("");
      return;
    }
    const trainerPhases = ["Generating split...", "Creating progression...", "Optimizing exercise selection..."];
    const dietitianPhases = ["Analyzing calories...", "Calculating macros...", "Building meal plan..."];
    const list = activeTab === "workout" ? trainerPhases : dietitianPhases;
    setThinkingText(list[0]);
    let step = 0;
    const interval = setInterval(() => {
      step = (step + 1) % list.length;
      setThinkingText(list[step]);
    }, 2000);
    return () => clearInterval(interval);
  }, [loading, activeTab]);

  // Toast & Import states
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleImportSingleMeal = async (meal: any, plan: MealPlan) => {
    setIsImporting(true);
    setError("");
    setSuccess("");
    const todayStr = new Date().toISOString().split("T")[0];
    try {
      await api.foodLogs.create({
        source: "AI_DIET_PLAN",
        mealType: meal.mealName,
        date: todayStr,
        foods: [
          {
            name: meal.description,
            calories: meal.macros.calories,
            protein: meal.macros.protein,
            carbs: meal.macros.carbs,
            fat: meal.macros.fat,
            servings: 1
          }
        ],
        importedAt: new Date().toISOString()
      } as any);
      
      onRefresh();
      showToast(`${meal.mealName} added to Nutrition Diary`);
    } catch (err: any) {
      setError("Meal import failed. Your nutrition diary was not modified.");
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportFullDay = async (plan: MealPlan) => {
    setIsImporting(true);
    setError("");
    setSuccess("");
    const todayStr = new Date().toISOString().split("T")[0];
    let count = 0;
    try {
      for (const meal of plan.meals) {
        const alreadyLogged = foodLogs.some(log => 
          log.date === todayStr &&
          log.mealType === meal.mealName &&
          log.source === "AI_DIET_PLAN" &&
          log.foods?.[0]?.name === meal.description
        );

        if (!alreadyLogged) {
          await api.foodLogs.create({
            source: "AI_DIET_PLAN",
            mealType: meal.mealName,
            date: todayStr,
            foods: [
              {
                name: meal.description,
                calories: meal.macros.calories,
                protein: meal.macros.protein,
                carbs: meal.macros.carbs,
                fat: meal.macros.fat,
                servings: 1
              }
            ],
            importedAt: new Date().toISOString()
          } as any);
          count++;
        }
      }

      onRefresh();
      if (count > 0) {
        showToast(`${count} meals successfully imported`);
      } else {
        showToast("All meals for today are already logged!");
      }
    } catch (err: any) {
      setError("Meal import failed. Your nutrition diary was not modified.");
    } finally {
      setIsImporting(false);
    }
  };

  // Confirmation modal states
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deleteType, setDeleteType] = useState<"workoutPlan" | "mealPlan" | null>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit Workout Plan modal states
  const [isEditWorkoutOpen, setIsEditWorkoutOpen] = useState(false);
  const [editingWorkoutPlan, setEditingWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [editWorkoutName, setEditWorkoutName] = useState("");
  const [editWorkoutGoal, setEditWorkoutGoal] = useState("");
  const [editWorkoutDays, setEditWorkoutDays] = useState<{
    dayName: string;
    exercises: {
      name: string;
      recommendation: string;
      instructions?: string;
    }[];
  }[]>([]);
  const [updatingWorkout, setUpdatingWorkout] = useState(false);
  const [editWorkoutError, setEditWorkoutError] = useState("");

  // Edit Meal Plan modal states
  const [isEditMealOpen, setIsEditMealOpen] = useState(false);
  const [editingMealPlan, setEditingMealPlan] = useState<MealPlan | null>(null);
  const [editMealName, setEditMealName] = useState("");
  const [editMealTargetGoal, setEditMealTargetGoal] = useState("");
  const [editMealMeals, setEditMealMeals] = useState<{
    mealName: string;
    description: string;
    macros: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };
  }[]>([]);
  const [updatingMeal, setUpdatingMeal] = useState(false);
  const [editMealError, setEditMealError] = useState("");

  const handleStartEditWorkout = (plan: WorkoutPlan) => {
    setEditingWorkoutPlan(plan);
    setEditWorkoutName(plan.name);
    setEditWorkoutGoal(plan.goal);
    setEditWorkoutDays(plan.days.map(d => ({
      dayName: d.dayName,
      exercises: d.exercises.map(ex => ({ ...ex }))
    })));
    setEditWorkoutError("");
    setIsEditWorkoutOpen(true);
  };

  const handleEditWorkoutAddDay = () => {
    setEditWorkoutDays([...editWorkoutDays, { dayName: `Day ${editWorkoutDays.length + 1}`, exercises: [{ name: "", recommendation: "" }] }]);
  };

  const handleEditWorkoutRemoveDay = (dayIdx: number) => {
    setEditWorkoutDays(editWorkoutDays.filter((_, i) => i !== dayIdx));
  };

  const handleEditWorkoutAddExercise = (dayIdx: number) => {
    const updated = [...editWorkoutDays];
    updated[dayIdx].exercises.push({ name: "", recommendation: "", instructions: "" });
    setEditWorkoutDays(updated);
  };

  const handleEditWorkoutRemoveExercise = (dayIdx: number, exIdx: number) => {
    const updated = [...editWorkoutDays];
    updated[dayIdx].exercises = updated[dayIdx].exercises.filter((_, i) => i !== exIdx);
    setEditWorkoutDays(updated);
  };

  const handleEditWorkoutUpdateExercise = (dayIdx: number, exIdx: number, field: string, val: any) => {
    const updated = [...editWorkoutDays];
    updated[dayIdx].exercises[exIdx] = { ...updated[dayIdx].exercises[exIdx], [field]: val };
    setEditWorkoutDays(updated);
  };

  const handleUpdateWorkoutPlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkoutPlan) return;
    const planId = editingWorkoutPlan.id || editingWorkoutPlan._id;
    if (!planId) {
      setEditWorkoutError("Missing plan ID.");
      return;
    }

    if (!editWorkoutName.trim()) {
      setEditWorkoutError("Please specify a plan name.");
      return;
    }

    setUpdatingWorkout(true);
    setEditWorkoutError("");
    setSuccess("");
    setError("");

    try {
      await api.workoutPlans.update(planId, {
        name: editWorkoutName,
        goal: editWorkoutGoal,
        days: editWorkoutDays
      });
      setSuccess("Workout plan updated successfully!");
      setIsEditWorkoutOpen(false);
      setEditingWorkoutPlan(null);
      onRefresh();
    } catch (err: any) {
      setEditWorkoutError(err.message || "Failed to update workout plan.");
    } finally {
      setUpdatingWorkout(false);
    }
  };

  const handleStartEditMeal = (plan: MealPlan) => {
    setEditingMealPlan(plan);
    setEditMealName(plan.name);
    setEditMealTargetGoal(plan.targetGoal);
    setEditMealMeals(plan.meals.map(m => ({
      mealName: m.mealName,
      description: m.description,
      macros: { ...m.macros }
    })));
    setEditMealError("");
    setIsEditMealOpen(true);
  };

  const handleEditMealAddMealRow = () => {
    setEditMealMeals([...editMealMeals, { mealName: "Snack", description: "", macros: { calories: 150, protein: 10, carbs: 15, fat: 5 } }]);
  };

  const handleEditMealRemoveMealRow = (idx: number) => {
    setEditMealMeals(editMealMeals.filter((_, i) => i !== idx));
  };

  const handleEditMealUpdateMealRow = (idx: number, field: string, val: any) => {
    const updated = [...editMealMeals];
    if (field.startsWith("macros.")) {
      const macroKey = field.split(".")[1];
      updated[idx].macros = { ...updated[idx].macros, [macroKey]: val };
    } else {
      updated[idx] = { ...updated[idx], [field]: val };
    }
    setEditMealMeals(updated);
  };

  const handleUpdateMealPlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMealPlan) return;
    const planId = editingMealPlan.id || editingMealPlan._id;
    if (!planId) {
      setEditMealError("Missing plan ID.");
      return;
    }

    if (!editMealName.trim()) {
      setEditMealError("Please specify a diet plan name.");
      return;
    }

    setUpdatingMeal(true);
    setEditMealError("");
    setSuccess("");
    setError("");

    try {
      await api.mealPlans.update(planId, {
        name: editMealName,
        targetGoal: editMealTargetGoal,
        meals: editMealMeals
      });
      setSuccess("Diet plan updated successfully!");
      setIsEditMealOpen(false);
      setEditingMealPlan(null);
      onRefresh();
    } catch (err: any) {
      setEditMealError(err.message || "Failed to edit diet plan.");
    } finally {
      setUpdatingMeal(false);
    }
  };

  const handleGenerateWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.generateWorkoutPlan({
        fitnessGoal: workoutGoal,
        experienceLevel: workoutExp,
        workoutDays: Number(workoutDays),
        workoutDuration: Number(workoutDuration),
        equipment: workoutPref.split(",").map(s => s.trim()),
        specialNeeds: workoutNotes
      });
      console.log("[AI IMPORT]\nWorkout generated");
      setSuccess("Your context-aware AI Elite Trainer workout plan has been generated and activated!");
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to generate AI workout plan.");
    } finally {
      setLoading(false);
    }
  };

  const handleImport = (plan: WorkoutPlan, dayIdx: number) => {
    if (!onImportWorkout) return;
    
    let title = `${plan.name} - Day ${dayIdx + 1}`;
    let exercises: any[] = [];
    let duration = 60;
    let notes = `Imported from Elite AI Workout Split (${plan.goal})`;

    const plansDays = plan.richDays && plan.richDays.length > 0 ? plan.richDays : null;
    if (plansDays && plansDays[dayIdx]) {
      const day = plansDays[dayIdx];
      title = `${plan.name} - Day ${day.day}: ${day.title}`;
      duration = day.estimatedDuration || 60;
      notes = `Focus: ${day.focus}. ${plan.summary || ""}`;
      exercises = (day.exercises || []).map((ex: any) => ({
        name: ex.name,
        sets: Number(ex.sets) || 3,
        reps: parseInt(ex.reps) || 10,
        weight: 60,
        durationMinutes: Math.round(duration / (day.exercises.length || 1)) || 10,
        caloriesBurned: 0
      }));
    } else if (plan.days && plan.days[dayIdx]) {
      const day = plan.days[dayIdx];
      title = `${plan.name} - ${day.dayName}`;
      notes = plan.summary || `Imported from Elite AI Workout Split (${plan.goal})`;
      exercises = (day.exercises || []).map((ex: any) => {
        let sets = 3;
        let reps = 10;
        if (ex.recommendation) {
          const setMatch = ex.recommendation.match(/(\d+)\s*sets/i);
          if (setMatch) sets = parseInt(setMatch[1]);
          const repMatch = ex.recommendation.match(/(\d+)\s*reps/i);
          if (repMatch) reps = parseInt(repMatch[1]);
        }
        return {
          name: ex.name,
          sets,
          reps,
          weight: 60,
          durationMinutes: 10,
          caloriesBurned: 0
        };
      });
    }

    onImportWorkout({
      title,
      exercises,
      duration,
      notes
    });

    console.log("[AI IMPORT]\nWorkout transferred to Planned Workouts");
    console.log(`[AI IMPORT]\nExercises imported: ${exercises.length}`);
  };

  const handleGenerateMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const recentWorkoutsTxt = workoutLogs && workoutLogs.length > 0
        ? workoutLogs.slice(0, 4).map(log => `${log.title} on ${log.date} (burned ${log.totalCaloriesBurned} kcal across ${log.totalDuration} minutes)`).join("; ")
        : "No recently completed workouts logged.";
      const activeSplitsTxt = workoutPlans && workoutPlans.length > 0
        ? workoutPlans.map(p => `${p.name} (${p.goal})`).join(", ")
        : "No custom workout plan configured.";
      
      const workoutHistoryText = `Active Splits: ${activeSplitsTxt}. Recent Training Activity: ${recentWorkoutsTxt}`;

      await api.mealPlans.generate({
        goal: user.goal || mealGoal || "Fitness Maintenance",
        calories: targetCalories,
        style: dietStyle,
        age: user.age || 25,
        gender: user.gender || "Male",
        height: user.height || 175,
        weight: user.weight || 75,
        activityLevel: user.activityLevel || 1.55,
        caloriesTarget: targetCalories,
        proteinTarget: targetProtein,
        carbsTarget: targetCarbs,
        fatTarget: targetFat,
        dietStyle: dietStyle,
        workoutHistory: workoutHistoryText
      });
      setSuccess(`Your personalized ${dietStyle} diet plan was calculated and compiled!`);
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to generate AI diet plans.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDeletePlan = async () => {
    if (!itemToDelete || !deleteType) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      if (deleteType === "workoutPlan") {
        await api.workoutPlans.delete(itemToDelete);
        setSuccess("Workout plan removed successfully!");
      } else {
        await api.mealPlans.delete(itemToDelete);
        setSuccess("Diet template removed successfully!");
      }
      onRefresh();
      setIsConfirmOpen(false);
      setItemToDelete(null);
      setDeleteType(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete plan.");
      setIsConfirmOpen(false);
      setItemToDelete(null);
      setDeleteType(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div id="ai-presentation" className="space-y-6">
      {/* TABS SELECTOR */}
      <div className="flex gap-1 border-b border-slate-800 pb-px overflow-x-auto whitespace-nowrap scrollbar-none">
        <button
          onClick={() => handleTabChange("coach")}
          className={`flex-1 md:flex-initial shrink-0 py-3 px-6 text-sm font-medium border-b-2 font-sans flex items-center justify-center gap-2 transition focus:outline-none ${
            activeTab === "coach"
              ? "border-violet-500 text-violet-400 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sparkles className="w-4 h-4 text-violet-400" /> AI Fitness Coach
        </button>
        <button
          onClick={() => handleTabChange("workout")}
          className={`flex-1 md:flex-initial shrink-0 py-3 px-6 text-sm font-medium border-b-2 font-sans flex items-center justify-center gap-2 transition focus:outline-none ${
            activeTab === "workout"
              ? "border-teal-500 text-teal-400 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Dumbbell className="w-4 h-4 text-teal-400" /> AI Elite Trainer
        </button>
        <button
          onClick={() => handleTabChange("meal")}
          className={`flex-1 md:flex-initial shrink-0 py-3 px-6 text-sm font-medium border-b-2 font-sans flex items-center justify-center gap-2 transition focus:outline-none ${
            activeTab === "meal"
              ? "border-emerald-500 text-emerald-400 font-bold"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Apple className="w-4 h-4 text-emerald-400" /> AI Dietitian Advisor
        </button>
      </div>

      {error && <div className="bg-red-950/40 border border-red-900 text-red-200 text-sm p-3 rounded-lg">{error}</div>}
      {success && <div className="bg-emerald-950/40 border border-emerald-900 text-emerald-200 text-sm p-3 rounded-lg">{success}</div>}

      {activeTab === "coach" ? (
        <AICoachSection
          user={user}
          workoutPlans={workoutPlans}
          mealPlans={mealPlans}
          workoutLogs={workoutLogs}
          foodLogs={foodLogs}
          streak={streak}
          measurements={measurements}
          onRefresh={onRefresh}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* INPUT SPECIFIER SIDEBAR */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm h-fit space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-teal-500/10 text-teal-400 rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Plan Generation</h3>
              <p className="text-[10px] text-slate-500">Inputs guide precision models</p>
            </div>
          </div>

          {activeTab === "workout" ? (
            <form onSubmit={handleGenerateWorkout} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Fitness Target Goal</label>
                <select
                  id="select-workout-goal"
                  value={workoutGoal}
                  onChange={e => setWorkoutGoal(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-sans"
                >
                  <option value="Gain Lean Muscle Mass">Gain Lean Muscle Mass</option>
                  <option value="Maximum Strength Builder Split">Maximum Strength Builder Split</option>
                  <option value="Cardiometabolic Fat Loss">Cardiometabolic Fat Loss</option>
                  <option value="Agility & Athletic Conditioning Routines">Agility & Athletic Conditioning</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Your Experience Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {["Beginner", "Intermediate", "Advanced"].map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setWorkoutExp(lvl)}
                      className={`py-1 px-1.5 rounded border text-[10px] font-medium focus:outline-none transition ${
                        workoutExp === lvl
                          ? "bg-teal-500/15 border-teal-500 text-teal-400"
                          : "bg-slate-950 border-slate-800 text-slate-400"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Workout Days</label>
                  <select
                    value={workoutDays}
                    onChange={e => setWorkoutDays(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-sans"
                  >
                    <option value="3">3 Days/Week</option>
                    <option value="4">4 Days/Week</option>
                    <option value="5">5 Days/Week</option>
                    <option value="6">6 Days/Week</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Duration</label>
                  <select
                    value={workoutDuration}
                    onChange={e => setWorkoutDuration(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-sans"
                  >
                    <option value="30">30 mins</option>
                    <option value="45">45 mins</option>
                    <option value="60">60 mins</option>
                    <option value="75">75 mins</option>
                    <option value="90">90 mins</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Fittings & Equipment Preference</label>
                <input
                  type="text"
                  placeholder="e.g. dumbbell only, bodyweight calisthenics, standard gym access"
                  value={workoutPref}
                  onChange={e => setWorkoutPref(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Special Notes / Constraints</label>
                <textarea
                  placeholder="e.g. sore right knee, no heavy jumping, restrict back arches..."
                  value={workoutNotes}
                  onChange={e => setWorkoutNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-sans h-16 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-2 px-4 rounded-lg text-xs transition duration-200 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" /> {loading ? (thinkingText || "Generating split...") : "Generate AI Split"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleGenerateMeal} className="space-y-4 pt-2">
              {/* Diet Style Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Diet Style Preference
                </label>
                <select
                  id="select-diet-style"
                  value={dietStyle}
                  onChange={e => {
                    const val = e.target.value;
                    setDietStyle(val);
                    localStorage.setItem("fittrack_preferred_diet_style", val);
                  }}
                  className="w-full bg-slate-950 border border-slate-805 text-xs text-slate-200 py-2 px-3 rounded-lg focus:outline-none focus:border-emerald-500 font-sans cursor-pointer transition"
                >
                  <option value="Standard">Standard</option>
                  <option value="High Protein">High Protein</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Vegan">Vegan</option>
                  <option value="Keto">Keto</option>
                  <option value="Indian">Indian Diet 🇮🇳</option>
                  <option value="Budget Friendly">Budget Friendly 💸</option>
                </select>
              </div>

              {/* Readonly Nutrition Target Information Card */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4.5 space-y-3.5 shadow-inner">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-mono">
                  <Apple className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Daily Nutrition Target</span>
                </div>
                
                <div className="divide-y divide-slate-800/60">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs text-slate-400 font-sans">BMR:</span>
                    <span className="text-xs font-bold text-slate-300 font-mono">{userBmr} kcal</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs text-slate-400 font-sans">TDEE:</span>
                    <span className="text-xs font-bold text-slate-300 font-mono">{userTdee} kcal</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs text-slate-400 font-sans">Goal Adjustment ({user.goal || "Maintain"}):</span>
                    <span className={`text-xs font-bold font-mono ${
                      goalAdjustment.startsWith("+")
                        ? "text-emerald-400"
                        : goalAdjustment.startsWith("-")
                        ? "text-rose-405"
                        : "text-slate-300"
                    }`}>
                      {goalAdjustment} kcal
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2.5 pb-0.5">
                    <span className="text-xs font-bold text-slate-200 font-sans">Target Calories:</span>
                    <span className="text-sm font-extrabold text-emerald-400 font-mono">{targetCalories} kcal</span>
                  </div>
                </div>

                {/* Macromolecules Sub-Grid */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <div className="bg-[#121620] border border-slate-800/60 rounded-xl p-2 text-center">
                    <span className="block text-[8px] uppercase tracking-wider text-slate-500 font-mono">PRO</span>
                    <span className="text-xs font-bold text-teal-400 font-mono">{targetProtein}g</span>
                  </div>
                  <div className="bg-[#121620] border border-slate-800/60 rounded-xl p-2 text-center">
                    <span className="block text-[8px] uppercase tracking-wider text-slate-500 font-mono">CARB</span>
                    <span className="text-xs font-bold text-amber-500 font-mono">{targetCarbs}g</span>
                  </div>
                  <div className="bg-[#121620] border border-slate-800/60 rounded-xl p-2 text-center">
                    <span className="block text-[8px] uppercase tracking-wider text-slate-500 font-mono">FAT</span>
                    <span className="text-xs font-bold text-rose-400 font-mono">{targetFat}g</span>
                  </div>
                </div>
              </div>

              {/* Generate Diet Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs transition duration-200 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>{loading ? (thinkingText || "Computing Diet Style...") : "Generate AI Diet"}</span>
              </button>
            </form>
          )}
        </div>

        {/* OUTPUT GENERATED PLAN STREAM DISPLAY */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === "workout" ? (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Dumbbell className="w-4 h-4 text-teal-400" /> Active Workout splits ({workoutPlans.length})
              </h3>

              {workoutPlans.length === 0 ? (
                <div className="bg-slate-905 border border-slate-800 rounded-xl p-10 text-center space-y-4 max-w-sm mx-auto">
                  <Dumbbell className="w-8 h-8 text-teal-500/40 mx-auto animate-pulse" />
                  <p className="text-xs text-slate-400 font-sans">No workout plan found.</p>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("select-workout-goal") || document.querySelector("select");
                      if (el) {
                        el.scrollIntoView({ behavior: "smooth" });
                        setTimeout(() => (el as HTMLSelectElement).focus(), 300);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs tracking-wide transition cursor-pointer"
                  >
                    Generate AI Workout Plan
                  </button>
                </div>
              ) : (
                workoutPlans.map(plan => (
                  <div key={plan.id || plan._id} className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-5">
                    {/* Header */}
                    <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="text-base font-bold text-white flex items-center gap-1.5">
                          {plan.name}
                          <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                        </h4>
                        <div className="flex gap-4 text-[10px] text-slate-400 font-mono mt-1">
                          <span>📅 Created: {plan.createdAt}</span>
                          <span className="text-teal-400 italic">Target Goal: {plan.goal}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => handleStartEditWorkout(plan)}
                          className="text-teal-400 hover:bg-teal-950/25 p-1.5 rounded-lg border border-slate-800 hover:border-teal-900/30 transition focus:outline-none"
                          title="Edit Workout Plan"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setItemToDelete(plan.id || plan._id || "");
                            setDeleteType("workoutPlan");
                            setIsConfirmOpen(true);
                          }}
                          className="text-red-400 hover:bg-red-950/25 p-1.5 rounded-lg border border-slate-800 hover:border-red-900/30 transition focus:outline-none"
                          title="Delete Workout Plan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* AI Motivation & Summary Banner */}
                    {plan.summary && (
                      <div className="bg-gradient-to-r from-slate-950 to-slate-900/60 p-4 rounded-xl border border-slate-850 border-l-4 border-l-yellow-500">
                        <h5 className="text-[11px] font-bold text-yellow-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 animate-pulse" /> Trainer's Motivation & Summary
                        </h5>
                        <p className="text-xs text-slate-300 leading-relaxed italic">"{plan.summary}"</p>
                      </div>
                    )}

                    {/* AI Evaluation Insights Matrix */}
                    {plan.analysis && plan.analysis.length > 0 && (
                      <div className="space-y-2">
                        <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">AI Biometrics & History Evaluation</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {plan.analysis.map((item, idx) => {
                            // Find icon based on common words
                            const lower = item.toLowerCase();
                            let label = "Insight Card";
                            let decoration = "border-l-indigo-500 text-indigo-400";
                            if (idx === 0 || lower.includes("frequency") || lower.includes("consistency")) {
                              label = "Training Consistency";
                              decoration = "border-l-teal-500 text-teal-400";
                            } else if (idx === 1 || lower.includes("density") || lower.includes("volume")) {
                              label = "Workout Density";
                              decoration = "border-l-purple-500 text-purple-400";
                            } else if (idx === 2 || lower.includes("balance") || lower.includes("recovery")) {
                              label = "Muscle Balance & Recovery";
                              decoration = "border-l-amber-500 text-amber-400";
                            } else if (idx === 3 || lower.includes("progres") || lower.includes("overload")) {
                              label = "Progression Mechanics";
                              decoration = "border-l-rose-500 text-rose-400";
                            }

                            return (
                              <div key={idx} className={`bg-slate-950/40 p-3 rounded-lg border border-slate-850/70 border-l-2 ${decoration}`}>
                                <h6 className="text-[10px] font-bold uppercase tracking-wider mb-1">{label}</h6>
                                <p className="text-xs text-slate-300 leading-relaxed">{item}</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Weekly Schedule Splits Selector */}
                    {plan.weeklySplit && plan.weeklySplit.length > 0 && (
                      <div className="space-y-2">
                        <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-teal-400" /> Weekly Split Protocol
                        </h5>
                        <div className="grid grid-cols-2 sm:grid-cols-7 gap-1.5">
                          {plan.weeklySplit.map((splitDay, idx) => {
                            const isRest = splitDay.toLowerCase().includes("rest");
                            return (
                              <div
                                key={idx}
                                className={`p-2 rounded-lg text-center border transition-all ${
                                  isRest
                                    ? "bg-slate-950/20 border-slate-850/60 text-slate-500"
                                    : "bg-teal-500/10 border-teal-500/25 text-teal-400 font-semibold shadow-sm"
                                }`}
                              >
                                <span className="block text-[9px] text-slate-500 uppercase tracking-wider font-semibold">Day {idx + 1}</span>
                                <span className="text-[10px] block truncate mt-0.5" title={splitDay.split("-")[1] || splitDay}>
                                  {isRest ? "REST" : (splitDay.split("-")[1]?.trim() || "TRAIN")}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Day-by-Day Rich Workout Cards */}
                    <div className="space-y-3.5">
                      <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-teal-400" /> Day-by-day training sessions
                      </h5>

                      <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                        {plan.richDays && plan.richDays.length > 0 ? (
                          plan.richDays.map((day: any, dIdx: number) => (
                            <div key={dIdx} className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 space-y-3">
                              <div className="flex justify-between items-center bg-slate-900/50 p-2 rounded-lg border border-slate-850">
                                <h6 className="text-xs font-bold text-teal-400 flex items-center gap-1">
                                  <Activity className="w-3.5 h-3.5" />
                                  Day {day.day}: {day.title}
                                </h6>
                                <div className="flex gap-3 text-[10px] text-slate-400 font-mono">
                                  <span>🎯 Focus: {day.focus}</span>
                                  <span>⏱️ {day.estimatedDuration} mins</span>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                                {day.exercises.map((ex: any, eIdx: number) => (
                                  <div key={eIdx} className="bg-slate-900/40 p-2.5 rounded border border-slate-850 text-xs flex flex-col justify-between">
                                    <span className="font-semibold text-slate-200">{ex.name}</span>
                                    <div className="flex gap-3 text-[10px] font-mono mt-1 w-full text-slate-400 border-t border-slate-850/50 pt-1">
                                      <span className="text-teal-300 font-bold">⏱️ Sets: {ex.sets}</span>
                                      <span className="text-teal-300 font-bold">🔁 Reps: {ex.reps}</span>
                                      {ex.restSeconds && (
                                        <span className="text-amber-400">⏲️ Rest: {ex.restSeconds}s</span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))
                        ) : (
                          plan.days.map((day, dIdx) => (
                            <div key={dIdx} className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 space-y-2">
                              <h5 className="text-xs font-bold text-teal-400 flex items-center gap-1">
                                <Activity className="w-3.5 h-3.5" />
                                {day.dayName}
                              </h5>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                                {day.exercises.map((ex, eIdx) => (
                                  <div key={eIdx} className="bg-slate-900/40 p-2.5 rounded border border-slate-850 text-xs">
                                    <span className="font-semibold text-slate-200">{ex.name}</span>
                                    <p className="text-[10px] text-teal-300 font-mono mt-0.5">{ex.recommendation}</p>
                                    {ex.instructions && <p className="text-[10px] text-slate-500 leading-relaxed mt-1">{ex.instructions}</p>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Weekly Overload Progression Recommendations Timeline */}
                    {plan.weeklyProgression && typeof plan.weeklyProgression === "object" && (
                      <div className="space-y-2.5 border-t border-slate-800 pt-3">
                        <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                          <Activity className="w-3.5 h-3.5 text-teal-400" />
                          4-Week Progression Roadmap
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 font-sans">
                          {Object.keys(plan.weeklyProgression).map((weekKey, index) => {
                            const val = (plan.weeklyProgression as any)[weekKey];
                            if (!val) return null;
                            return (
                              <div key={weekKey} className="bg-slate-950/30 p-2.5 rounded-lg border border-slate-850/60">
                                <span className="block text-[9px] font-bold uppercase text-yellow-500 mb-1">Week {index + 1} Tactics</span>
                                <p className="text-[11px] text-slate-300 leading-relaxed">{val}</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Transfer to Workout Editor / Planned Workouts Section */}
                    {onImportWorkout && (() => {
                      const currentDayIdx = selectedImportDay[plan.id || plan._id || ""] ?? 0;
                      const daysList = plan.richDays && plan.richDays.length > 0 ? plan.richDays : plan.days || [];

                      return (
                        <div className="bg-[#0f1115] p-5 rounded-2xl border border-white/5 w-full mt-5 space-y-4 shadow-inner overflow-hidden">
                          {/* Small Section Header */}
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-teal-400 uppercase tracking-wider font-mono">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>AI Generated Workout Import</span>
                          </div>

                          {/* Main Title & Explanation */}
                          <div className="space-y-1">
                            <h5 className="text-sm font-semibold text-white font-sans">
                              Transfer Session to Planned Workouts
                            </h5>
                            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                              Select a session from this customized AI split to automatically populate your target workout planner on the Planned Workouts page.
                            </p>
                          </div>

                          {/* Select Workout Day Block */}
                          <div className="space-y-1.5">
                            <label className="block text-xs text-slate-400 font-semibold font-sans">
                              Select a workout day
                            </label>
                            <select
                              id="select-import-day"
                              value={currentDayIdx}
                              onChange={e => setSelectedImportDay({
                                ...selectedImportDay,
                                [plan.id || plan._id || ""]: parseInt(e.target.value)
                              })}
                              className="w-full bg-[#161a22] border border-white/5 rounded-xl py-2.5 px-3.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 font-sans transition-all cursor-pointer"
                            >
                              {daysList.map((day: any, idx: number) => (
                                <option key={idx} value={idx}>
                                  Day {idx + 1}: {day.title || day.dayName || `Session ${idx + 1}`}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Refactored Button */}
                          <button
                            id="btn-import-workout"
                            type="button"
                            onClick={() => handleImport(plan, currentDayIdx)}
                            className="w-full py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs rounded-xl shadow-md cursor-pointer hover:shadow-teal-500/10 focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all flex items-center justify-center gap-2"
                          >
                            <Dumbbell className="w-3.5 h-3.5" />
                            <span>Import to Planned Workouts</span>
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Apple className="w-4 h-4 text-emerald-400" /> Active Diet plans ({mealPlans.length})
              </h3>

              {mealPlans.length === 0 ? (
                <div className="bg-slate-905 border border-slate-800 rounded-xl p-10 text-center space-y-4 max-w-sm mx-auto">
                  <Apple className="w-8 h-8 text-emerald-500/40 mx-auto animate-pulse" />
                  <p className="text-xs text-slate-400 font-sans">No nutrition plans found.</p>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("select-diet-style") || document.querySelector("select");
                      if (el) {
                        el.scrollIntoView({ behavior: "smooth" });
                        setTimeout(() => (el as HTMLSelectElement).focus(), 300);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs tracking-wide transition cursor-pointer"
                  >
                    Generate AI Nutrition Plan
                  </button>
                </div>
              ) : (
                mealPlans.map(plan => (
                  <div key={plan.id || plan._id} className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
                    <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="text-base font-bold text-white flex items-center gap-1.5">
                          {plan.name}
                          <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                        </h4>
                        <div className="flex gap-4 text-[10px] text-slate-400 font-mono mt-1">
                          <span>📅 Created: {plan.createdAt}</span>
                          <span className="text-emerald-400 italic">Core Target: {plan.targetGoal}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => handleStartEditMeal(plan)}
                          className="text-teal-400 hover:bg-teal-950/25 p-1.5 rounded-lg border border-slate-800 hover:border-teal-900/30 transition focus:outline-none"
                          title="Edit Diet Plan"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setItemToDelete(plan.id || plan._id || "");
                            setDeleteType("mealPlan");
                            setIsConfirmOpen(true);
                          }}
                          className="text-red-400 hover:bg-red-950/25 p-1.5 rounded-lg border border-slate-800 hover:border-red-900/30 transition focus:outline-none"
                          title="Delete Diet Plan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Import Entire Day Callout */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-950/40 border border-slate-800/80 p-3.5 rounded-xl gap-3">
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-slate-300 block">Nutrition Diary Sync</span>
                        <span className="text-[10px] text-slate-500 block">Quick track this entire meal plan to your active food targets.</span>
                      </div>
                      <button
                        id="btn-import-full-day"
                        type="button"
                        disabled={isImporting}
                        onClick={() => handleImportFullDay(plan)}
                        className="py-2 px-4 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 select-none shadow-md shadow-emerald-500/5 active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Import Full Day to Nutrition Diary</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[350px] overflow-y-auto pr-1">
                      {plan.meals.map((meal, mIdx) => {
                        const todayStr = new Date().toISOString().split("T")[0];
                        const alreadyLogged = foodLogs.some(log => 
                          log.date === todayStr &&
                          log.mealType === meal.mealName &&
                          log.source === "AI_DIET_PLAN" &&
                          log.foods?.[0]?.name === meal.description
                        );

                        return (
                          <div key={mIdx} className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 flex flex-col justify-between space-y-4">
                            <div>
                              <div className="flex justify-between items-start gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 font-mono leading-none">{meal.mealName}</span>
                                {alreadyLogged ? (
                                  <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500 font-sans select-none bg-slate-900 px-2 py-1 rounded-md border border-slate-800/40">
                                    <Check className="w-3 h-3 text-emerald-500 stroke-[3]" />
                                    <span>Logged</span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isImporting}
                                    onClick={() => handleImportSingleMeal(meal, plan)}
                                    className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-emerald-350 font-sans cursor-pointer bg-emerald-500/10 hover:bg-emerald-500/20 py-1 px-2.5 rounded-lg border border-emerald-500/20 active:scale-95 transition disabled:opacity-50"
                                  >
                                    <Plus className="w-3 h-3 stroke-[3]" />
                                    <span>Log Meal</span>
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-slate-300 mt-2 leading-relaxed font-sans">"{meal.description}"</p>
                            </div>
                            <div className="border-t border-slate-850 pt-2 flex flex-wrap gap-x-3 text-[10px] text-slate-500 font-mono">
                              <span className="text-slate-300 font-semibold">🔥 {meal.macros.calories} Kcal</span>
                              <span>P: {meal.macros.protein}g</span>
                              <span>C: {meal.macros.carbs}g</span>
                              <span>F: {meal.macros.fat}g</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
      )}

      <ConfirmModal
        isOpen={isConfirmOpen}
        title={deleteType === "workoutPlan" ? "Delete Workout Plan" : "Delete Diet Template"}
        message={deleteType === "workoutPlan" ? "Are you sure you want to delete this workout plan?" : "Are you sure you want to delete this diet template?"}
        isLoading={deleting}
        onConfirm={handleConfirmDeletePlan}
        onCancel={() => {
          setIsConfirmOpen(false);
          setItemToDelete(null);
          setDeleteType(null);
        }}
        confirmColor="red"
      />

      {/* CUSTOM EDIT WORKOUT PLAN MODAL */}
      {isEditWorkoutOpen && (
        <div id="edit-workout-plan-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div 
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm transition-opacity duration-350" 
            onClick={updatingWorkout ? undefined : () => setIsEditWorkoutOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-10 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2 select-none">
                <Dumbbell className="w-5 h-5 text-teal-400" />
                Edit AI Workout Plan
              </h3>
              <button 
                type="button" 
                onClick={() => setIsEditWorkoutOpen(false)}
                disabled={updatingWorkout}
                className="text-slate-400 hover:text-white p-1 text-sm focus:outline-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateWorkoutPlanSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {editWorkoutError && (
                <div className="bg-red-950/40 border border-red-900 text-red-200 text-xs p-3 rounded-lg">
                  {editWorkoutError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Plan Name</label>
                  <input
                    type="text"
                    required
                    value={editWorkoutName}
                    onChange={e => setEditWorkoutName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Fitness Goal</label>
                  <input
                    type="text"
                    required
                    value={editWorkoutGoal}
                    onChange={e => setEditWorkoutGoal(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Workout Days / Sessions</h4>
                  <button
                    type="button"
                    onClick={handleEditWorkoutAddDay}
                    className="text-teal-400 hover:text-teal-300 border border-teal-850 hover:border-teal-700/60 rounded-md py-1 px-2.5 text-[11px] flex items-center gap-1 focus:outline-none"
                  >
                    <Plus className="w-3 h-3" /> Add Day
                  </button>
                </div>

                <div className="space-y-6 max-h-[40vh] overflow-y-auto pr-1">
                  {editWorkoutDays.map((day, dIdx) => (
                    <div key={dIdx} className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-3">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Day Heading</label>
                          <input
                            type="text"
                            required
                            value={day.dayName}
                            onChange={e => {
                              const updated = [...editWorkoutDays];
                              updated[dIdx].dayName = e.target.value;
                              setEditWorkoutDays(updated);
                            }}
                            className="bg-slate-900 border border-slate-850 rounded py-1 px-2 text-xs text-teal-400 font-semibold focus:outline-none w-full sm:w-1/2"
                          />
                        </div>
                        {editWorkoutDays.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleEditWorkoutRemoveDay(dIdx)}
                            className="text-red-400 hover:text-red-350 p-1 text-xs focus:outline-none"
                          >
                            Remove Day
                          </button>
                        )}
                      </div>

                      <div className="space-y-3 border-l border-teal-500/20 pl-3">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">Movements</span>
                          <button
                            type="button"
                            onClick={() => handleEditWorkoutAddExercise(dIdx)}
                            className="text-xs text-teal-400 hover:text-teal-350"
                          >
                            + Add Movement
                          </button>
                        </div>

                        {day.exercises.map((ex, eIdx) => (
                          <div key={eIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                            <div className="sm:col-span-4">
                              <input
                                type="text"
                                required
                                placeholder="Movement Name"
                                value={ex.name}
                                onChange={e => handleEditWorkoutUpdateExercise(dIdx, eIdx, "name", e.target.value)}
                                className="w-full bg-slate-900 border border-slate-850 rounded py-1 px-2 text-xs text-slate-100"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <input
                                type="text"
                                required
                                placeholder="⏱️ e.g. 4 sets x 8 reps"
                                value={ex.recommendation}
                                onChange={e => handleEditWorkoutUpdateExercise(dIdx, eIdx, "recommendation", e.target.value)}
                                className="w-full bg-slate-900 border border-slate-850 rounded py-1 px-2 text-xs text-teal-300 font-mono"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <input
                                type="text"
                                placeholder="Special Instructions"
                                value={ex.instructions || ""}
                                onChange={e => handleEditWorkoutUpdateExercise(dIdx, eIdx, "instructions", e.target.value)}
                                className="w-full bg-slate-900 border border-slate-850 rounded py-1 px-2 text-[11px] text-slate-400"
                              />
                            </div>
                            {day.exercises.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleEditWorkoutRemoveExercise(dIdx, eIdx)}
                                className="text-red-400 hover:text-red-300 p-1 text-sm focus:outline-none ml-2"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            <div className="bg-slate-950/60 border-t border-slate-800/80 px-6 py-4 flex items-center justify-end gap-3 flex-shrink-0">
              <button
                type="button"
                disabled={updatingWorkout}
                onClick={() => setIsEditWorkoutOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors focus:outline-none disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingWorkout}
                onClick={handleUpdateWorkoutPlanSubmit}
                className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition duration-200 focus:outline-none disabled:opacity-55"
              >
                {updatingWorkout ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM EDIT DIET PLAN MODAL */}
      {isEditMealOpen && (
        <div id="edit-meal-plan-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div 
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm transition-opacity duration-350" 
            onClick={updatingMeal ? undefined : () => setIsEditMealOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-10 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2 select-none">
                <Apple className="w-5 h-5 text-emerald-400" />
                Edit AI Diet Plan
              </h3>
              <button 
                type="button" 
                onClick={() => setIsEditMealOpen(false)}
                disabled={updatingMeal}
                className="text-slate-400 hover:text-white p-1 text-sm focus:outline-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateMealPlanSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {editMealError && (
                <div className="bg-red-950/40 border border-red-900 text-red-200 text-xs p-3 rounded-lg">
                  {editMealError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Plan Name</label>
                  <input
                    type="text"
                    required
                    value={editMealName}
                    onChange={e => setEditMealName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Diet Goal Target</label>
                  <input
                    type="text"
                    required
                    value={editMealTargetGoal}
                    onChange={e => setEditMealTargetGoal(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Macros & Meals Composition</h4>
                  <button
                    type="button"
                    onClick={handleEditMealAddMealRow}
                    className="text-teal-400 hover:text-teal-300 border border-teal-850 hover:border-teal-700/60 rounded-md py-1 px-2.5 text-[11px] flex items-center gap-1 focus:outline-none"
                  >
                    <Plus className="w-3 h-3" /> Add Meal Slot
                  </button>
                </div>

                <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-1">
                  {editMealMeals.map((meal, idx) => (
                    <div key={idx} className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-3">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex-1 sm:col-span-4">
                          <label className="block text-[9px] text-slate-500 font-bold uppercase mb-0.5">Meal Slot / Name</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Breakfast"
                            value={meal.mealName}
                            onChange={e => handleEditMealUpdateMealRow(idx, "mealName", e.target.value)}
                            className="bg-slate-900 border border-slate-850 rounded py-1 px-2 text-xs text-slate-100 focus:outline-none w-full sm:w-1/2"
                          />
                        </div>
                        {editMealMeals.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleEditMealRemoveMealRow(idx)}
                            className="text-red-400 hover:text-red-305 p-1 text-xs focus:outline-none"
                          >
                            Remove Meal
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="block text-[9px] text-slate-500 font-semibold uppercase mb-0.5">Diet Description</label>
                        <input
                          type="text"
                          required
                          value={meal.description}
                          placeholder="What foods to eat..."
                          onChange={e => handleEditMealUpdateMealRow(idx, "description", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-850 rounded py-1 px-2 text-xs text-slate-200"
                        />
                      </div>

                      <div className="grid grid-cols-4 gap-2 border-t border-slate-900/60 pt-2 font-mono">
                        <div>
                          <label className="block text-[9px] text-slate-500 select-none uppercase text-center font-sans">Kcal</label>
                          <input
                            type="number"
                            required
                            min="0"
                            value={meal.macros.calories}
                            onChange={e => handleEditMealUpdateMealRow(idx, "macros.calories", parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-905 border border-slate-850 rounded py-1 text-xs text-center text-slate-300 font-bold bg-slate-900 focus:outline-none focus:border-teal-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-slate-500 select-none uppercase text-center font-sans">Protein</label>
                          <input
                            type="number"
                            required
                            min="0"
                            value={meal.macros.protein}
                            onChange={e => handleEditMealUpdateMealRow(idx, "macros.protein", parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-905 border border-slate-850 rounded py-1 text-xs text-center text-teal-400 font-medium bg-slate-900 focus:outline-none focus:border-teal-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-slate-500 select-none uppercase text-center font-sans">Carbs</label>
                          <input
                            type="number"
                            required
                            min="0"
                            value={meal.macros.carbs}
                            onChange={e => handleEditMealUpdateMealRow(idx, "macros.carbs", parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-905 border border-slate-850 rounded py-1 text-xs text-center text-amber-400 font-medium bg-slate-900 focus:outline-none focus:border-teal-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-slate-500 select-none uppercase text-center font-sans">Fat</label>
                          <input
                            type="number"
                            required
                            min="0"
                            value={meal.macros.fat}
                            onChange={e => handleEditMealUpdateMealRow(idx, "macros.fat", parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-905 border border-slate-850 rounded py-1 text-xs text-center text-rose-400 font-medium bg-slate-900 focus:outline-none focus:border-teal-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            <div className="bg-slate-950/60 border-t border-slate-800/80 px-6 py-4 flex items-center justify-end gap-3 flex-shrink-0">
              <button
                type="button"
                disabled={updatingMeal}
                onClick={() => setIsEditMealOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors focus:outline-none disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingMeal}
                onClick={handleUpdateMealPlanSubmit}
                className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition duration-200 focus:outline-none disabled:opacity-55"
              >
                {updatingMeal ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-500 text-slate-950 font-bold px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-emerald-400 font-sans text-xs animate-bounce animate-duration-300">
          <Check className="w-4 h-4 text-slate-950 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from "react";
import { UserProfile, UserStreak, WorkoutLog, FoodLog, WorkoutPlan, MealPlan, ProgressPhoto, BodyMeasurement } from "./types";
import { api } from "./services/api";
import { calculateBiometrics } from "./utils/biometrics";
import { WorkoutSection } from "./components/WorkoutSection";
import { NutritionSection } from "./components/NutritionSection";
import AccountSettingsModal from "./components/AccountSettingsModal";
import { MeasuresSection } from "./components/MeasuresSection";
import { ProgressSection } from "./components/ProgressSection";
import { AIPresentation } from "./components/AIPresentation";
import AuthPage from "./components/AuthPage";
import {
  Sparkles,
  Dumbbell,
  Apple,
  TrendingUp,
  Camera,
  Activity,
  User,
  LogOut,
  Flame,
  ShieldCheck,
  Settings,
  Zap,
  Target,
  Edit2
} from "lucide-react";

export default function App() {
  const [isLogged, setIsLogged] = useState(false);
  const [activeTab, setActiveTab] = useState<"dashboard" | "workout" | "nutrition" | "biometrics" | "progress" | "ai">("dashboard");

  // User States
  const [user, setUser] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<"user" | "admin">("user");
  const [streak, setStreak] = useState<UserStreak>({ workoutStreak: 0, nutritionStreak: 0, weightTrackerStreak: 0 });

  // Auth Forms
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState(28);
  const [gender, setGender] = useState("Male");
  const [height, setHeight] = useState(175);
  const [weight, setWeight] = useState(70);
  const [goal, setGoal] = useState("Maintenance");

  // Lists Logged
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Import workout temporary state
  const [importedWorkout, setImportedWorkout] = useState<{
    title: string;
    exercises: any[];
    duration?: number;
    notes?: string;
  } | null>(null);

  // Profile Settings Edit Box
  const [showSettings, setShowSettings] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editCalories, setEditCalories] = useState(2200);
  const [editProtein, setEditProtein] = useState(150);
  const [editCarbs, setEditCarbs] = useState(250);
  const [editFat, setEditFat] = useState(70);
  const [settingsError, setSettingsError] = useState("");

  // Complete Profile Edit States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileAge, setProfileAge] = useState(28);
  const [profileGender, setProfileGender] = useState("Male");
  const [profileHeight, setProfileHeight] = useState(175);
  const [profileWeight, setProfileWeight] = useState(70);
  const [profileGoal, setProfileGoal] = useState("Maintenance");
  const [profileActivityLevel, setProfileActivityLevel] = useState(1.55);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    if (user) {
      setProfileAge(user.age || 28);
      setProfileGender(user.gender || "Male");
      setProfileHeight(user.height || 175);
      setProfileWeight(user.weight || 70);
      setProfileGoal(user.goal || "Maintenance");
      setProfileActivityLevel(user.activityLevel || 1.55);
    }
  }, [user]);

  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (api.auth.isLoggedIn()) {
      fetchGlobalData();
    }
  }, []);

  const fetchGlobalData = async () => {
    try {
      const profile = await api.auth.getProfile();
      setUser(profile.user);
      setStreak(profile.streak);
      // Fallback admin checks
      if (profile.user.email.toLowerCase().includes("admin")) {
        setRole("admin");
      }

      setEditCalories(profile.user.targetCalories || 2200);
      setEditProtein(profile.user.targetProtein || 150);
      setEditCarbs(profile.user.targetCarbs || 250);
      setEditFat(profile.user.targetFat || 70);

      setIsLogged(true);

      // Async loading histories
      const [w, f, wp, mp, ph, bm] = await Promise.all([
        api.workouts.list(),
        api.foodLogs.list(),
        api.workoutPlans.list(),
        api.mealPlans.list(),
        api.progressPhotos.list(),
        api.measurements.list()
      ]);

      setWorkoutLogs(w);
      setFoodLogs(f);
      setWorkoutPlans(wp);
      setMealPlans(mp);
      setPhotos(ph);
      setMeasurements(bm);
    } catch (err: any) {
      console.warn("Failed to query records, session may be stale");
      api.auth.clearToken();
      setIsLogged(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError("Email and password fields are mandatory!");
      return;
    }

    setLoading(true);
    setAuthError("");

    try {
      if (isSignup) {
        await api.auth.signup({
          email,
          password,
          name,
          age,
          gender,
          height,
          weight,
          goal
        });
      } else {
        await api.auth.login({ email, password });
      }
      setEmail("");
      setPassword("");
      setName("");
      await fetchGlobalData();
    } catch (err: any) {
      setAuthError(err.message || "Authentication process failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMacros = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSettingsError("");
    try {
      const res = await api.auth.updateProfile({
        targetCalories: Number(editCalories),
        targetProtein: Number(editProtein),
        targetCarbs: Number(editCarbs),
        targetFat: Number(editFat)
      });
      setUser(res.user);
      setShowSettings(false);
    } catch (err: any) {
      setSettingsError(err.message || "Failed to update target macros.");
    }
  };

  // Dynamic macro target calculations (Mifflin-St Jeor formula + customizable Activity Multiplier)
  const computeClientCalculations = () => {
    const age = Number(profileAge) || 28;
    const height = Number(profileHeight) || 175;
    const weight = Number(profileWeight) || 70;
    const gender = String(profileGender || "Male").trim();
    const goal = String(profileGoal || "Maintenance").trim();
    const actLevel = Number(profileActivityLevel) || 1.55;

    const res = calculateBiometrics({
      age,
      height,
      weight,
      gender,
      goal,
      activityLevel: actLevel
    });

    return {
      bmr: res.bmr,
      tdee: res.tdee,
      calories: res.targetCalories,
      protein: res.targetProtein,
      carbs: res.targetCarbs,
      fat: res.targetFat
    };
  };

  const computed = computeClientCalculations();
  const computedBmr = computed.bmr;
  const computedTdee = computed.tdee;
  const computedCalories = computed.calories;
  const computedProtein = computed.protein;
  const computedCarbs = computed.carbs;
  const computedFat = computed.fat;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileError("");
    try {
      const res = await api.auth.updateProfile({
        age: Number(profileAge),
        gender: String(profileGender),
        height: Number(profileHeight),
        weight: Number(profileWeight),
        goal: String(profileGoal),
        activityLevel: Number(profileActivityLevel)
      });
      setUser(res.user);
      localStorage.setItem("fittrack_user", JSON.stringify(res.user));
      await fetchGlobalData();
      setIsEditingProfile(false);
    } catch (err: any) {
      setProfileError(err.message || "Failed to save profile changes.");
    }
  };

  const syncBiometricWeight = (newWeight: number) => {
    if (user) {
      setUser({ ...user, weight: newWeight });
    }
  };

  const logout = () => {
    api.auth.clearToken();
    setIsLogged(false);
    setUser(null);
    setRole("user");
  };

  if (!isLogged) {
    return (
      <AuthPage
        onLoginSuccess={(u) => {
          setUser(u);
          if (u.email.toLowerCase().includes("admin")) {
            setRole("admin");
          } else {
            setRole("user");
          }
          setEditCalories(u.targetCalories || 2200);
          setEditProtein(u.targetProtein || 150);
          setEditCarbs(u.targetCarbs || 250);
          setEditFat(u.targetFat || 70);
          
          setIsLogged(true);
          fetchGlobalData();
        }}
      />
    );
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const todayFoodLogs = foodLogs.filter(f => f.date === todayStr);
  const todayCalsEaten = todayFoodLogs.reduce((sum, log) => sum + (log.totalCalories || 0), 0);
  const todayWorkouts = workoutLogs.filter(w => w.date === todayStr);
  const todayCalsBurned = todayWorkouts.reduce((sum, log) => sum + (log.totalCaloriesBurned || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-teal-500 selection:text-slate-950">
      {!isOnline && (
        <div className="bg-amber-950/80 border-b border-amber-800 text-amber-200 text-xs px-4 py-2.5 text-center flex items-center justify-center gap-2 font-sans animate-pulse sticky top-0 z-[1000] backdrop-blur-md">
          <Activity className="w-4 h-4 text-amber-500 shrink-0" />
          <span>You appear to be offline. Reconnect to resume live telemetry backups & AI guidance.</span>
          <button
            onClick={() => setIsOnline(navigator.onLine)}
            className="bg-amber-800 hover:bg-amber-700 text-white font-semibold text-[10px] px-2 py-0.5 rounded ml-2 border border-amber-600 transition focus:outline-none cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      {/* HEADER RAIL */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-6 h-6 text-teal-400" />
            <span className="text-lg font-bold tracking-tight text-white font-sans">FitMe</span>
          </div>

          <div className="flex items-center gap-3">
            {role === "admin" && (
              <span className="bg-rose-500/10 text-rose-400 font-mono text-[10px] uppercase font-bold py-0.5 px-2 rounded-full border border-rose-500/20 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Admin Mode
              </span>
            )}
            <div className="text-xs text-slate-400 font-sans hidden sm:block">
              Welcome, <span className="text-white font-semibold">{user?.name || user?.email}</span>
            </div>
            <button
              onClick={() => setShowAccountModal(true)}
              className="p-1.5 text-teal-400 hover:text-teal-350 rounded border border-slate-800 hover:border-teal-700 bg-slate-950/40 focus:outline-none flex items-center gap-1 px-2.5 text-xs font-mono font-bold tracking-tight uppercase"
              title="Account Settings"
            >
              <User className="w-3.5 h-3.5" /> Settings
            </button>
            <button
              onClick={logout}
              className="p-1.5 text-red-400 hover:text-red-300 rounded border border-slate-800 hover:border-red-955 bg-slate-950/40 focus:outline-none"
              title="Logout session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* CORE HUB GRID */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row gap-6">
        {/* NAV STATS RAIL */}
        <aside className="w-full md:w-64 space-y-4 shrink-0">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block mb-1">Interactive Sections</span>
            <div className="space-y-1">
              {[
                { id: "dashboard", label: "Overview Dashboard", icon: Activity },
                { id: "workout", label: "Perform Workouts", icon: Dumbbell },
                { id: "nutrition", label: "Nutrition Diary", icon: Apple },
                { id: "biometrics", label: "Body Biometrics", icon: TrendingUp },
                { id: "progress", label: "Body Snapshots", icon: Camera },
                { id: "ai", label: "AI Advice", icon: Sparkles }
              ].map(btn => {
                const IconComp = btn.icon;
                return (
                  <button
                    key={btn.id}
                    onClick={() => setActiveTab(btn.id as any)}
                    className={`w-full flex items-center gap-2.5 text-xs font-semibold py-2 px-3 rounded-lg text-left transition focus:outline-none ${
                      activeTab === btn.id
                        ? "bg-teal-500/10 text-teal-400 border border-teal-500/15"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-950/40 border border-transparent"
                    }`}
                  >
                    <IconComp className="w-4 h-4 shrink-0 text-teal-400" />
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ACTIVE DAY HIGHLIGHTS */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs space-y-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">Consolidated Streak Badges</span>
            <div className="space-y-2">
              <div className="flex justify-between items-center bg-slate-950/40 p-2 rounded border border-slate-900">
                <span className="flex items-center gap-1.5"><Flame className="w-3.5 h-3.5 text-orange-400" /> Workout Streak</span>
                <span className="font-mono font-bold text-orange-400 text-sm">{streak?.workoutStreak || 0} Days</span>
              </div>
              <div className="flex justify-between items-center bg-slate-950/40 p-2 rounded border border-slate-900">
                <span className="flex items-center gap-1.5"><Apple className="w-3.5 h-3.5 text-emerald-400" /> Nutrition Streak</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">{streak?.nutritionStreak || 0} Days</span>
              </div>
              <div className="flex justify-between items-center bg-slate-950/40 p-2 rounded border border-slate-900">
                <span className="flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5 text-blue-400" /> Weigh-In Streak</span>
                <span className="font-mono font-bold text-blue-400 text-sm">{streak?.weightTrackerStreak || 0} Days</span>
              </div>
            </div>
          </div>
        </aside>

        {/* WORKSPACE SECTION */}
        <div className="flex-1 min-w-0">

          {/* DASHBOARD TAB WRITER */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* ADMIN CONTROLLER DECK */}
              {role === "admin" && (
                <div className="bg-rose-950/25 border border-rose-900 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-rose-400 animate-pulse" />
                    <div>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">Super Control Administration Deck</h3>
                      <p className="text-[10px] text-rose-300 font-sans">Bi-directional role testing and live metrics metrics logs status</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-1">
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-900/60 font-mono text-xs">
                      <span className="text-slate-500 text-[10px] block font-sans">Database Provider</span>
                      <span className="text-amber-400">MongoDB Hybrid JSON store</span>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-900/60 font-mono text-xs">
                      <span className="text-slate-500 text-[10px] block font-sans">Total Gym Workouts Logged</span>
                      <span className="text-rose-400 font-bold">{workoutLogs.length} Records</span>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-900/60 font-mono text-xs">
                      <span className="text-slate-500 text-[10px] block font-sans">Nutrition meals tracked</span>
                      <span className="text-emerald-400 font-bold">{foodLogs.length} Records</span>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-900/60 font-mono text-xs flex flex-col justify-between">
                      <span className="text-slate-500 text-[10px] block font-sans">Active Role Simulation</span>
                      <div className="flex gap-1.5 mt-0.5">
                        <button
                          onClick={() => setRole("user")}
                          className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-[9px] font-bold py-0.5 px-1 rounded border border-slate-800 focus:outline-none"
                        >Toggle User</button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STATS OVERVIEW DECK */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between min-h-[140px] shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Calorie Intake</h4>
                    <Apple className="w-4 h-4 text-teal-400" />
                  </div>
                  <div>
                    <span className="text-3xl font-mono font-bold text-white">{todayCalsEaten}</span>
                    <span className="text-xs text-slate-500 ml-1">kcal logged</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 italic">Remaining allocation: {Math.max(0, (user?.targetCalories || 2000) - todayCalsEaten)} kcal</p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between min-h-[140px] shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Workout Heat</h4>
                    <Flame className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <span className="text-3xl font-mono font-bold text-orange-400">{todayCalsBurned}</span>
                    <span className="text-xs text-slate-500 ml-1">kcal burned</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 italic">Recorded workouts today: {todayWorkouts.length} splits</p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between min-h-[140px] shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Net Calories Balance</h4>
                    <Activity className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <span className="text-3xl font-mono font-bold text-white">{todayCalsEaten - todayCalsBurned}</span>
                    <span className="text-xs text-slate-500 ml-1">net kcal</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 italic">Deficit active relative to profile BMR metrics</p>
                </div>
              </div>

              {/* DETAILED ACTIVE HUD PROFILE DECK */}
              <div id="detailed-active-hud-profile-deck" className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold text-white">Your Biometrics Profile Summary</h3>
                  {!isEditingProfile && (
                    <button
                      id="btn-edit-profile"
                      onClick={() => setIsEditingProfile(true)}
                      className="flex items-center gap-1 text-xs font-semibold py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors focus:outline-none"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit Profile
                    </button>
                  )}
                </div>

                {profileError && (
                  <div className="bg-red-950/40 border border-red-900 text-red-200 text-xs p-3 rounded-lg">
                    {profileError}
                  </div>
                )}

                {isEditingProfile ? (
                  <form id="form-edit-profile" onSubmit={handleSaveProfile} className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-sans">Age (years)</label>
                        <input
                          id="input-edit-age"
                          type="number"
                          value={profileAge}
                          onChange={e => setProfileAge(parseInt(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-sans">Height (cm)</label>
                        <input
                          id="input-edit-height"
                          type="number"
                          value={profileHeight}
                          onChange={e => setProfileHeight(parseInt(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-sans">Weight (kg)</label>
                        <input
                          id="input-edit-weight"
                          type="number"
                          step="0.1"
                          value={profileWeight}
                          onChange={e => setProfileWeight(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-800/40 pt-4">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-sans">Gender</label>
                        <select
                          id="select-edit-gender"
                          value={profileGender}
                          onChange={e => setProfileGender(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-sans"
                          required
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-sans">Goal</label>
                        <select
                          id="select-edit-goal"
                          value={profileGoal}
                          onChange={e => setProfileGoal(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-sans"
                          required
                        >
                          <option value="Fat Loss">Fat Loss</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="Muscle Gain">Muscle Gain</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1 font-sans">Activity Level</label>
                        <select
                          id="select-edit-activity"
                          value={profileActivityLevel}
                          onChange={e => setProfileActivityLevel(parseFloat(e.target.value) || 1.55)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                          required
                        >
                          <option value="1.2">Sedentary (1.20)</option>
                          <option value="1.375">Lightly Active (1.375)</option>
                          <option value="1.55">Moderately Active (1.55)</option>
                          <option value="1.725">Very Active (1.725)</option>
                          <option value="1.9">Extra Active (1.90)</option>
                        </select>
                      </div>
                    </div>

                    <div className="border-t border-slate-800/60 pt-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-teal-400">Auto Calculated Targets</span>
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold">Auto Generated</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                        <div>
                          <label className="block text-xs text-slate-500 mb-1 font-sans text-center">BMR</label>
                          <input
                            id="input-read-bmr"
                            type="text"
                            value={`${computedBmr} kcal`}
                            readOnly
                            className="w-full bg-slate-950/60 border border-slate-800/80 border-dashed rounded-lg py-1.5 px-3 text-xs text-slate-400 cursor-not-allowed font-mono text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1 font-sans text-center">TDEE</label>
                          <input
                            id="input-read-tdee"
                            type="text"
                            value={`${computedTdee} kcal`}
                            readOnly
                            className="w-full bg-slate-950/60 border border-slate-800/80 border-dashed rounded-lg py-1.5 px-3 text-xs text-slate-400 cursor-not-allowed font-mono text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1 font-sans text-center">Calories</label>
                          <input
                            id="input-read-calories"
                            type="text"
                            value={`${computedCalories} kcal`}
                            readOnly
                            className="w-full bg-slate-950/60 border border-slate-800/80 border-dashed rounded-lg py-1.5 px-3 text-xs text-slate-400 cursor-not-allowed font-mono text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1 font-sans text-center">Protein</label>
                          <input
                            id="input-read-protein"
                            type="text"
                            value={`${computedProtein} g`}
                            readOnly
                            className="w-full bg-slate-950/60 border border-slate-800/80 border-dashed rounded-lg py-1.5 px-3 text-xs text-slate-400 cursor-not-allowed font-mono text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1 font-sans text-center">Carbs</label>
                          <input
                            id="input-read-carbs"
                            type="text"
                            value={`${computedCarbs} g`}
                            readOnly
                            className="w-full bg-slate-950/60 border border-slate-800/80 border-dashed rounded-lg py-1.5 px-3 text-xs text-slate-400 cursor-not-allowed font-mono text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1 font-sans text-center">Fat</label>
                          <input
                            id="input-read-fat"
                            type="text"
                            value={`${computedFat} g`}
                            readOnly
                            className="w-full bg-slate-950/60 border border-slate-800/80 border-dashed rounded-lg py-1.5 px-3 text-xs text-slate-400 cursor-not-allowed font-mono text-center"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-2 border-t border-slate-800/60 font-sans">
                      <button
                        id="btn-edit-cancel"
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="py-1 px-3 rounded text-xs text-slate-400 hover:text-slate-200 focus:outline-none"
                      >
                        Cancel
                      </button>
                      <button
                        id="btn-edit-save"
                        type="submit"
                        className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-1 px-4 rounded text-xs focus:outline-none transition-colors"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-2 font-sans">
                      <div className="space-y-1 bg-slate-950/35 p-3 rounded-lg border border-slate-800/40 text-center">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold animate-fade-in">Age</span>
                        <p className="text-sm font-semibold text-white">{user?.age || 28} Years</p>
                      </div>
                      <div className="space-y-1 bg-slate-950/35 p-3 rounded-lg border border-slate-800/40 text-center">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Gender</span>
                        <p className="text-sm font-semibold text-teal-400">{user?.gender || "Male"}</p>
                      </div>
                      <div className="space-y-1 bg-slate-950/35 p-3 rounded-lg border border-slate-800/40 text-center">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Height</span>
                        <p className="text-sm font-semibold text-white">{user?.height || 175} cm</p>
                      </div>
                      <div className="space-y-1 bg-slate-950/35 p-3 rounded-lg border border-slate-800/40 text-center">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Weight</span>
                        <p className="text-sm font-semibold text-white">{user?.weight || 70} kg</p>
                      </div>
                      <div className="space-y-1 bg-slate-950/35 p-3 rounded-lg border border-slate-800/40 text-center col-span-2 md:col-span-1">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Goal</span>
                        <p className="text-sm font-semibold text-amber-400">{user?.goal || "Maintenance"}</p>
                      </div>
                    </div>

                    <div className="border-t border-slate-800/60 pt-4 grid grid-cols-2 sm:grid-cols-6 gap-3">
                      <div className="bg-slate-950/20 p-2.5 rounded-lg border border-slate-800/60 text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-slate-500 mb-1 font-mono">BMR</span>
                        <span className="text-xs font-semibold text-slate-300 font-mono">{user?.bmr || 1620} kcal</span>
                      </div>
                      <div className="bg-slate-950/20 p-2.5 rounded-lg border border-slate-800/60 text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-slate-500 mb-1 font-mono">TDEE</span>
                        <span className="text-xs font-semibold text-teal-400 font-mono">{user?.tdee || 2500} kcal</span>
                      </div>
                      <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850 text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-slate-400 mb-1 font-mono">Target Calories</span>
                        <span className="text-xs font-bold text-white font-mono">{user?.targetCalories || 2200} kcal</span>
                      </div>
                      <div className="bg-slate-950/20 p-2.5 rounded-lg border border-slate-800/60 text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-slate-500 mb-1 font-mono">Protein Target</span>
                        <span className="text-xs font-semibold text-teal-400 font-mono">{user?.targetProtein || 150} g</span>
                      </div>
                      <div className="bg-slate-950/20 p-2.5 rounded-lg border border-slate-800/60 text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-slate-500 mb-1 font-mono">Carbs Target</span>
                        <span className="text-xs font-semibold text-amber-400 font-mono">{user?.targetCarbs || 250} g</span>
                      </div>
                      <div className="bg-slate-950/20 p-2.5 rounded-lg border border-slate-800/60 text-center">
                        <span className="block text-[9px] uppercase tracking-wider text-slate-500 mb-1 font-mono">Fat Target</span>
                        <span className="text-xs font-semibold text-rose-450 font-mono">{user?.targetFat || 70} g</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === "workout" && user && (
            <WorkoutSection
              user={user}
              workoutLogs={workoutLogs}
              onRefresh={fetchGlobalData}
              importedWorkout={importedWorkout}
              clearImportedWorkout={() => setImportedWorkout(null)}
            />
          )}

          {activeTab === "nutrition" && user && (
            <NutritionSection user={user} foodLogs={foodLogs} onRefresh={fetchGlobalData} />
          )}

          {activeTab === "biometrics" && user && (
            <MeasuresSection
              user={user}
              measurements={measurements}
              onRefresh={fetchGlobalData}
              onUpdateWeight={syncBiometricWeight}
              workoutLogs={workoutLogs}
              foodLogs={foodLogs}
              streak={streak}
            />
          )}

          {activeTab === "progress" && user && (
            <ProgressSection user={user} photos={photos} onRefresh={fetchGlobalData} />
          )}

          {activeTab === "ai" && user && (
            <AIPresentation
              user={user}
              workoutPlans={workoutPlans}
              mealPlans={mealPlans}
              workoutLogs={workoutLogs}
              foodLogs={foodLogs}
              streak={streak}
              measurements={measurements}
              onRefresh={fetchGlobalData}
              onImportWorkout={(workoutData) => {
                setImportedWorkout(workoutData);
                setActiveTab("workout");
              }}
            />
          )}
        </div>
      </main>

      {showAccountModal && user && (
        <AccountSettingsModal
          user={user}
          onClose={() => setShowAccountModal(false)}
          onUpdateUser={(updatedUser) => {
            setUser(updatedUser);
            localStorage.setItem("fittrack_user", JSON.stringify(updatedUser));
          }}
          onDeleteSuccess={() => {
            setShowAccountModal(false);
            logout();
          }}
        />
      )}

      {/* FOOTER */}
      <footer className="bg-slate-900 border-t border-slate-850 py-6 mt-12 text-center text-xs text-slate-500 font-mono">
        &copy; {new Date().getFullYear()} FitMe Studio by Kaushtubh Kumar Rao
      </footer>
    </div>
  );
}

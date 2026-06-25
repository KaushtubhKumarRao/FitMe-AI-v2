import React, { useState } from "react";
import { BodyMeasurement, UserProfile, WorkoutLog, FoodLog, UserStreak } from "../types";
import { api } from "../services/api";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import {
  Scale,
  Ruler,
  Heart,
  Sparkles,
  Activity,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  Award,
  TrendingUp,
  X,
  Check,
  Percent,
  ClipboardList
} from "lucide-react";
import { calculateBiometrics } from "../utils/biometrics";

interface MeasuresSectionProps {
  user: UserProfile;
  measurements: BodyMeasurement[];
  onRefresh: () => void;
  onUpdateWeight: (newWeight: number) => void;
  workoutLogs?: WorkoutLog[];
  foodLogs?: FoodLog[];
  streak?: UserStreak;
}

export const MeasuresSection: React.FC<MeasuresSectionProps> = ({
  user,
  measurements,
  onRefresh,
  onUpdateWeight,
  workoutLogs = [],
  foodLogs = [],
  streak
}) => {
  // Sort measurements: ascending for graphs/insights, and descending for the table
  const sortedHistoryAsc = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  const sortedHistoryDesc = [...measurements].sort((a, b) => b.date.localeCompare(a.date));

  const latestEntry = sortedHistoryAsc[sortedHistoryAsc.length - 1];

  // Form states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [weight, setWeight] = useState<number>(latestEntry?.weight || user.weight || 70);
  const [bodyFatPercent, setBodyFatPercent] = useState<number>(latestEntry?.bodyFatPercent || 15);
  const [chest, setChest] = useState<number>(latestEntry?.chest || 95);
  const [arms, setArms] = useState<number>(latestEntry?.arms || 35);
  const [waist, setWaist] = useState<number>(latestEntry?.waist || 80);
  const [hips, setHips] = useState<number>(latestEntry?.hips || 90);
  const [thighs, setThighs] = useState<number>(latestEntry?.thighs || 55);
  const [date, setDate] = useState<string>(new Date().toISOString().split("T")[0]);

  // Persistent Goal Weight state
  const [goalWeight, setGoalWeight] = useState<number>(() => {
    const saved = localStorage.getItem("fittrack_goal_weight");
    if (saved) return parseFloat(saved);
    if (user.goal === "Fat Loss" || user.goal?.toLowerCase().includes("loss")) {
      return Math.round((user.weight || 70) - 8);
    }
    if (user.goal === "Muscle Gain" || user.goal?.toLowerCase().includes("gain")) {
      return Math.round((user.weight || 70) + 6);
    }
    return user.weight || 70;
  });

  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInputVal, setGoalInputVal] = useState(goalWeight);

  // General BMR/TDEE calculator preferences
  const [calcGender, setCalcGender] = useState<string>(user.gender || "Male");
  const [calcActivity, setCalcActivity] = useState<number>(user.activityLevel || 1.55);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleSaveGoalWeight = () => {
    setGoalWeight(goalInputVal);
    localStorage.setItem("fittrack_goal_weight", String(goalInputVal));
    setIsEditingGoal(false);
    setSuccess("Goal weight updated successfully!");
    setTimeout(() => setSuccess(""), 4000);
  };

  // Phase 8: Hard Data Validation and Save Trigger
  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");

    // Weight range validation
    if (weight < 20 || weight > 300) {
      setError("Data rejected: Weight must be between 20kg and 300kg.");
      setLoading(false);
      return;
    }
    // Body fat range validation
    if (bodyFatPercent < 1 || bodyFatPercent > 60) {
      setError("Data rejected: Body fat % must be between 1.0% and 60.0%.");
      setLoading(false);
      return;
    }
    // Specific measurement human boundaries
    if (chest < 30 || chest > 250) {
      setError("Data rejected: Chest circumference must be between 30cm and 250cm (reasonable human bounds).");
      setLoading(false);
      return;
    }
    if (waist < 30 || waist > 250) {
      setError("Data rejected: Waist circumference must be between 30cm and 250cm.");
      setLoading(false);
      return;
    }
    if (arms < 10 || arms > 100) {
      setError("Data rejected: Arm/Bicep circumference must be between 10cm and 100cm.");
      setLoading(false);
      return;
    }
    if (thighs < 20 || thighs > 150) {
      setError("Data rejected: Thigh circumference must be between 20cm and 150cm.");
      setLoading(false);
      return;
    }
    if (hips < 30 || hips > 250) {
      setError("Data rejected: Hips circumference must be between 30cm and 250cm.");
      setLoading(false);
      return;
    }

    try {
      await api.measurements.save({
        date,
        weight,
        bodyFatPercent,
        chest,
        arms,
        waist,
        hips,
        thighs
      });

      setSuccess("Biometric Entry Saved");

      // Clean edit states
      setEditingId(null);
      onUpdateWeight(weight);
      onRefresh();

      // Clear toast after brief duration
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to finalize biometric coordinates.");
    } finally {
      setLoading(false);
    }
  };

  const handleEditEntry = (item: BodyMeasurement) => {
    setEditingId(item.id || item._id || "editing");
    setDate(item.date);
    setWeight(item.weight);
    setBodyFatPercent(item.bodyFatPercent || 0);
    setChest(item.chest || 0);
    setArms(item.arms || 0);
    setWaist(item.waist || 0);
    setHips(item.hips || 0);
    setThighs(item.thighs || 0);
    setSuccess("Loaded log into form for editing. Press 'Commit Updates' when done.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteEntry = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this measurement entry?")) return;
    try {
      setLoading(true);
      await api.measurements.delete(id);
      setSuccess("Entry removed successfully.");
      onRefresh();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to remove measurement.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEditing = () => {
    setEditingId(null);
    setSuccess("");
    setError("");
    // Re-fill with latest values
    if (latestEntry) {
      setWeight(latestEntry.weight);
      setBodyFatPercent(latestEntry.bodyFatPercent || 15);
      setChest(latestEntry.chest || 95);
      setArms(latestEntry.arms || 35);
      setWaist(latestEntry.waist || 80);
      setHips(latestEntry.hips || 90);
      setThighs(latestEntry.thighs || 55);
    }
  };

  const isDuplicateDate = !editingId && measurements.some(m => m.date === date);

  // Phase 1: Connect to unified calculateBiometrics Engine
  const computedBiometrics = calculateBiometrics({
    weight,
    height: user.height || 175,
    age: user.age || 28,
    gender: calcGender,
    goal: user.goal || "Maintenance",
    activityLevel: calcActivity
  });

  const bmi = weight / (((user.height || 175) / 100) * ((user.height || 175) / 100));
  let bmiCategory = "Normal weight";
  let bmiColor = "text-emerald-400";
  if (bmi < 18.5) {
    bmiCategory = "Underweight";
    bmiColor = "text-amber-400";
  } else if (bmi >= 25 && bmi < 29.9) {
    bmiCategory = "Overweight";
    bmiColor = "text-orange-400";
  } else if (bmi >= 29.9) {
    bmiCategory = "Obese";
    bmiColor = "text-rose-400";
  }

  // Phase 2: Progress Intelligence Trends
  const generateInsightsList = (): string[] => {
    if (sortedHistoryAsc.length < 2) {
      return ["Add another chronological measurement log to start generating Progress Analysis insights!"];
    }

    const current = sortedHistoryAsc[sortedHistoryAsc.length - 1];
    const currentDateVal = new Date(current.date).getTime();
    const targetPeriod = currentDateVal - 14 * 24 * 60 * 60 * 1000;

    // Find the closest comparison entry logged near 14 days ago
    let compEntry = sortedHistoryAsc[0];
    let minDiff = Math.abs(new Date(compEntry.date).getTime() - targetPeriod);

    for (let i = 0; i < sortedHistoryAsc.length - 1; i++) {
      const entryTime = new Date(sortedHistoryAsc[i].date).getTime();
      const diff = Math.abs(entryTime - targetPeriod);
      if (diff < minDiff) {
        minDiff = diff;
        compEntry = sortedHistoryAsc[i];
      }
    }

    const daysDiff = Math.max(
      1,
      Math.round(
        Math.abs(new Date(current.date).getTime() - new Date(compEntry.date).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );

    const wDiff = current.weight - compEntry.weight;
    const bfDiff = (current.bodyFatPercent || 0) - (compEntry.bodyFatPercent || 0);
    const waistDiff = (current.waist || 0) - (compEntry.waist || 0);
    const armDiff = (current.arms || 0) - (compEntry.arms || 0);
    const chestDiff = (current.chest || 0) - (compEntry.chest || 0);

    const insights: string[] = [];

    // Insight 1
    if (Math.abs(wDiff) > 0.1) {
      insights.push(
        `Weight ${wDiff > 0 ? "increased" : "reduced"} by ${Math.abs(wDiff).toFixed(
          1
        )}kg in the last ${daysDiff} days.`
      );
    } else {
      insights.push(
        `Scale weight stabilized beautifully at ${current.weight}kg over the past ${daysDiff} days.`
      );
    }

    // Insight 2
    if (Math.abs(waistDiff) >= 0.5) {
      insights.push(
        `Waist ${waistDiff > 0 ? "expanded" : "shrank"} by ${Math.abs(waistDiff)}cm, proving ${
          waistDiff < 0 ? "positive core reduction" : "increased abdominal energy storage"
        }.`
      );
    } else if (Math.abs(bfDiff) >= 0.2) {
      insights.push(
        `Body fat dropped by ${Math.abs(bfDiff).toFixed(1)}%, indicating high quality lipolysis progress.`
      );
    } else {
      insights.push(`Abdominal and subcutaneous fat levels remain extremely stable.`);
    }

    // Insight 3
    if (bfDiff < -0.1 && wDiff >= -0.2) {
      insights.push(
        "Active Body Recomposition trend detected: Fat percentage is dropping while lean physical weight remains constant."
      );
    } else if (armDiff > 0.2 || chestDiff > 0.2) {
      insights.push(
        "Anabolic musculature progression: Upper skeletal circumferences show progressive muscular expansion."
      );
    } else if (wDiff < -1.5 && daysDiff <= 7) {
      insights.push(
        "Decompressing rapidly: Sharp scale weight drop. Ensure your hydration and electrolyte matrices are topped up."
      );
    } else {
      insights.push(
        "Biometric ratios match up nicely. Maintain calculated caloric levels to sustain metabolic health."
      );
    }

    return insights.slice(0, 3);
  };

  const insightsList = generateInsightsList();

  // Phase 3: Goal Progress Tracker Card
  const startWeight =
    sortedHistoryAsc.length > 0 ? sortedHistoryAsc[0].weight : user.weight || 70;
  const currentWeight = latestEntry?.weight || user.weight || 70;
  const remainingWeightDiff = Math.abs(currentWeight - goalWeight);

  let progressPercentage = 0;
  if (user.goal === "Fat Loss" || user.goal?.toLowerCase().includes("loss")) {
    if (startWeight > goalWeight) {
      progressPercentage = Math.round(((startWeight - currentWeight) / (startWeight - goalWeight)) * 100);
    } else {
      progressPercentage = currentWeight <= goalWeight ? 100 : 0;
    }
  } else if (user.goal === "Muscle Gain" || user.goal?.toLowerCase().includes("gain")) {
    if (startWeight < goalWeight) {
      progressPercentage = Math.round(((currentWeight - startWeight) / (goalWeight - startWeight)) * 100);
    } else {
      progressPercentage = currentWeight >= goalWeight ? 100 : 0;
    }
  } else {
    progressPercentage = currentWeight === goalWeight ? 100 : 90;
  }
  progressPercentage = Math.max(0, Math.min(100, progressPercentage));

  // Phase 4: Body Recomposition Score Engine (0-100)
  const getRecompScore = (): { score: number; label: string; color: string } => {
    // 1. Workout adherence component (max 25 pts)
    const workFreq = workoutLogs.length;
    const workStreakBonus = Math.min(10, (streak?.workoutStreak || 0) * 2);
    const fitnessProgressPoints = Math.min(25, workFreq * 5 + workStreakBonus);

    // 2. Nutrition and protein tracking (max 25 pts)
    const nutritionLogged = foodLogs.length > 0;
    const proteinPoints = nutritionLogged ? 25 : 12;

    // 3. Muscle/Fat trends adaptation alignment (max 25 pts)
    let trendAgreementPoints = 15;
    if (sortedHistoryAsc.length >= 2) {
      const current = sortedHistoryAsc[sortedHistoryAsc.length - 1];
      const prev = sortedHistoryAsc[sortedHistoryAsc.length - 2];
      const waistDiff = (current.waist || 0) - (prev.waist || 0);
      const armDiff = (current.arms || 0) - (prev.arms || 0);

      if (user.goal === "Fat Loss" || user.goal?.toLowerCase().includes("loss")) {
        if (waistDiff < 0) trendAgreementPoints += 6;
        if (waistDiff === 0) trendAgreementPoints += 3;
      } else {
        if (armDiff > 0) trendAgreementPoints += 6;
        if (armDiff === 0) trendAgreementPoints += 3;
      }
    }
    trendAgreementPoints = Math.min(25, trendAgreementPoints);

    // 4. Standard Logging density component (max 25 pts)
    const densityCount = sortedHistoryAsc.length;
    const trackingConsistencyPoints = Math.min(25, densityCount * 4 + (streak?.nutritionStreak || 0) * 1.5);

    const score = Math.round(
      fitnessProgressPoints + proteinPoints + trendAgreementPoints + trackingConsistencyPoints
    );
    const finalScore = Math.max(10, Math.min(100, score));

    let label = "Needs Improvement";
    let color = "text-rose-500 bg-rose-500/10 border-rose-500/20";
    if (finalScore >= 85) {
      label = "Excellent Recomp Flow";
      color = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    } else if (finalScore >= 70) {
      label = "Good Adaptation";
      color = "text-teal-400 bg-teal-500/10 border-teal-500/20";
    } else if (finalScore >= 50) {
      label = "Average Consistency";
      color = "text-amber-500 bg-amber-500/10 border-amber-500/20";
    }

    return { score: finalScore, label, color };
  };

  const recompModule = getRecompScore();

  // Phase 6: Helper to find differences with previous element for table trend badges
  const getTrendBadge = (
    currentVal: number | undefined,
    prevVal: number | undefined,
    unit: string,
    invertColor: boolean = false
  ) => {
    if (currentVal === undefined || prevVal === undefined) return null;
    const diff = currentVal - prevVal;
    if (diff === 0) return null;

    const isPositiveChange = diff > 0;
    const isGood = invertColor ? !isPositiveChange : isPositiveChange;

    return (
      <span
        className={`inline-flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded ml-1 ${
          isGood
            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/10"
            : "bg-rose-500/10 text-rose-500 border border-rose-500/10"
        }`}
      >
        {diff > 0 ? "+" : ""}
        {diff.toFixed(1)}
        {unit}
      </span>
    );
  };

  const chartData = sortedHistoryAsc.map(item => ({
    date: item.date,
    weight: item.weight,
    bodyFat: item.bodyFatPercent || 0
  }));

  return (
    <div id="measures-section" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* LEFT COLUMN: HISTORY GRAPH & INTEGRATIONS */}
      <div className="lg:col-span-2 space-y-6">
        {/* PROGRESS LINE CHART CARD */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-sans font-medium tracking-tight text-white mb-2 flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-400" />
            Body Weight & Progress Trends
          </h2>
          <p className="text-xs text-slate-400 mb-6 font-sans">
            Chronological metric fluctuations and fat percentages
          </p>

          <div className="h-64 w-full">
            {chartData.length === 0 ? (
              <div className="h-full w-full flex items-center justify-center text-xs text-slate-500 bg-slate-950/40 border border-slate-900 rounded-lg">
                No historical records captured yet. Log metrics to plot curves!
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="date"
                    stroke="#64748b"
                    style={{ fontSize: "10px", fontFamily: "var(--font-mono)" }}
                  />
                  <YAxis
                    stroke="#64748b"
                    style={{ fontSize: "10px", fontFamily: "var(--font-mono)" }}
                    domain={["dataMin - 3", "dataMax + 3"]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#1e293b",
                      fontSize: "12px",
                      borderRadius: "8px"
                    }}
                    itemStyle={{ color: "#38bdf8" }}
                    labelStyle={{ color: "#94a3b8" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="#0d9488"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                    name="Weight (kg)"
                  />
                  <Line
                    type="monotone"
                    dataKey="bodyFat"
                    stroke="#f43f5e"
                    strokeWidth={1.5}
                    dot={{ r: 2 }}
                    name="Body Fat (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* PHASE 2 — PROGRESS INTELLIGENCE CARD */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-teal-400" />
            <h3 className="text-lg font-sans font-medium tracking-tight text-white">
              Progress Analysis
            </h3>
          </div>
          <p className="text-xs text-slate-400 mb-4 font-sans">
            AI-mode biometrics trend evaluation and local body recomp metrics
          </p>

          <div className="space-y-3 pt-1">
            {insightsList.map((insight, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800"
              >
                <div className="h-2 w-2 rounded-full bg-teal-400 mt-1.5 flex-shrink-0" />
                <p className="text-xs text-slate-300 font-sans leading-relaxed">{insight}</p>
              </div>
            ))}
          </div>
        </div>

        {/* PHASE 4 — BODY RECOMPOSITION SCORE CARD */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-1">
            <h3 className="text-lg font-sans font-medium text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              Body Recomposition Score
            </h3>
            <span
              className={`text-[11px] font-sans font-bold px-2.5 py-1 rounded-full border ${recompModule.color}`}
            >
              {recompModule.label}
            </span>
          </div>
          <p className="text-xs text-slate-400 mb-4 font-sans font-normal">
            Calculated health status using workout persistence, macronutrient balance, and localized physical
            adaptations
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center pt-2">
            <div className="md:col-span-1 text-center py-4 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <div className="text-5xl font-mono font-black text-white">{recompModule.score}</div>
              <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider pt-1">
                Active Index Score
              </div>
            </div>

            <div className="md:col-span-3 space-y-3 font-sans">
              <div className="text-xs text-slate-300 leading-relaxed">
                Your body's recomp status indicates how effectively you are gaining skeletal density while utilizing fat
                lipids. Maintain consistent records to lock down a higher index!
              </div>

              <div className="relative w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800/80">
                <div
                  className={`absolute top-0 left-0 h-full rounded-full bg-gradient-to-r ${
                    recompModule.score >= 85
                      ? "from-teal-500 to-emerald-400"
                      : recompModule.score >= 70
                      ? "from-amber-500 to-teal-400"
                      : "from-rose-500 to-amber-500"
                  }`}
                  style={{ width: `${recompModule.score}%` }}
                />
              </div>

              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>0 BASE</span>
                <span>50 AVERAGE</span>
                <span>85 EXCELLENT</span>
                <span>100 ELITE</span>
              </div>
            </div>
          </div>
        </div>

        {/* METRICS HUD CALCULATOR CODES */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-400" />
            Fitness Biometrics Engine
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* BMI CARD */}
            <div className="bg-slate-950/60 p-4 border border-slate-800 rounded-xl text-center space-y-1">
              <span className="text-xs text-slate-400 font-sans select-none block">Body Mass Index (BMI)</span>
              <div className="text-3xl font-mono font-bold text-white py-1">{bmi ? bmi.toFixed(1) : "0.0"}</div>
              <span className={`text-xs font-semibold ${bmiColor}`}>{bmiCategory}</span>
              <p className="text-[9px] text-slate-500 pt-1">Healthy BMI range: 18.5 - 24.9</p>
            </div>

            {/* BMR CARD */}
            <div className="bg-slate-950/60 p-4 border border-slate-800 rounded-xl space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span>Basal Burn (BMR)</span>
                <select
                  value={calcGender}
                  onChange={e => setCalcGender(e.target.value)}
                  className="bg-slate-900 border border-slate-800 py-0.5 px-1.5 rounded text-[10px] text-slate-300 focus:outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="text-center">
                <div className="text-3xl font-mono font-bold text-teal-400 py-1">
                  {computedBiometrics.bmr}
                </div>
                <span className="text-xs text-slate-500 font-sans block">kcal / absolute rest daily burn</span>
              </div>
              <p className="text-[9px] text-slate-500 text-center">Calories needed for base organ functions</p>
            </div>

            {/* TDEE CARD */}
            <div className="bg-slate-950/60 p-4 border border-slate-800 rounded-xl space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span>Daily Outlay (TDEE)</span>
                <select
                  value={calcActivity}
                  onChange={e => setCalcActivity(parseFloat(e.target.value))}
                  className="bg-slate-900 border border-slate-800 py-0.5 px-0.5 rounded text-[10px] text-slate-300 focus:outline-none max-w-[95px]"
                >
                  <option value={1.2}>Sedentary (1.2)</option>
                  <option value={1.375}>Light Active (1.375)</option>
                  <option value={1.55}>Mod. Active (1.55)</option>
                  <option value={1.725}>Very Active (1.725)</option>
                  <option value={1.9}>Elite Athlete (1.9)</option>
                </select>
              </div>
              <div className="text-center">
                <div className="text-3xl font-mono font-bold text-amber-500 py-1">
                  {computedBiometrics.tdee}
                </div>
                <span className="text-xs text-slate-500 font-sans block">kcal / maintenance baseline</span>
              </div>
              <p className="text-[9px] text-slate-500 text-center">
                Cut target: {Math.max(800, computedBiometrics.tdee - 500)} kcal
              </p>
            </div>
          </div>
        </div>

        {/* PHASE 5 — MEASUREMENT HISTORY TABLE */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 mb-2">
            <ClipboardList className="w-5 h-5 text-teal-400" />
            <h3 className="text-lg font-sans font-medium text-white">Measurement History</h3>
          </div>
          <p className="text-xs text-slate-400 mb-6 font-sans">
            Verify progress trends, correct logs, or remove invalid historical parameters
          </p>

          <div className="overflow-x-auto">
            {sortedHistoryDesc.length === 0 ? (
              <div className="text-center py-10 space-y-4 bg-slate-950/30 border border-slate-800 rounded-xl font-sans max-w-sm mx-auto">
                <Ruler className="w-8 h-8 text-teal-500/50 mx-auto" />
                <p className="text-xs text-slate-400">No body measurements available.</p>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("weight-input-field") || document.querySelector("input[name='weight']");
                    if (el) {
                      el.scrollIntoView({ behavior: "smooth" });
                      setTimeout(() => (el as HTMLInputElement).focus(), 300);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs tracking-wide transition cursor-pointer"
                >
                  Add Measurement
                </button>
              </div>
            ) : (
              <>
                {/* Desktop view */}
                <table className="w-full text-left border-collapse font-sans text-xs hidden md:table">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[9px] font-bold">
                      <th className="py-2.5 px-1.5 font-bold">Date</th>
                      <th className="py-2.5 px-1.5 font-bold">Weight</th>
                      <th className="py-2.5 px-1.5 font-bold">Body Fat %</th>
                      <th className="py-2.5 px-1.5 font-bold">Chest</th>
                      <th className="py-2.5 px-1.5 font-bold">Waist</th>
                      <th className="py-2.5 px-1.5 font-bold">Arms</th>
                      <th className="py-2.5 px-1.5 font-bold">Thighs</th>
                      <th className="py-2.5 px-1.5 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {sortedHistoryDesc.map((item, index) => {
                      // Match item index in Chronological sorted array to find previous item
                      const chronoIndex = sortedHistoryAsc.findIndex(c => c.id === item.id);
                      const prevChronoItem = chronoIndex > 0 ? sortedHistoryAsc[chronoIndex - 1] : undefined;
                      const isLatest = index === 0;

                      return (
                        <tr
                          key={item.id || item._id}
                          className={`hover:bg-slate-950/40 transition-colors ${
                            isLatest ? "bg-teal-500/[0.02] border-l border-teal-500/30" : ""
                          }`}
                        >
                          <td className="py-3 px-1.5 font-mono font-medium text-slate-300 whitespace-nowrap">
                            <span className="flex items-center gap-1.5">
                              {isLatest && (
                                <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse flex-shrink-0" title="Latest measurement log" />
                              )}
                              {item.date}
                            </span>
                          </td>
                          <td className="py-3 px-1.5 text-slate-200">
                            <span className="font-mono font-semibold">{item.weight}</span>kg
                            {getTrendBadge(item.weight, prevChronoItem?.weight, "kg", true)}
                          </td>
                          <td className="py-3 px-1.5 text-slate-200">
                            <span className="font-mono font-semibold">{item.bodyFatPercent || 0}</span>%
                            {getTrendBadge(item.bodyFatPercent, prevChronoItem?.bodyFatPercent, "%", true)}
                          </td>
                          <td className="py-3 px-1.5 text-slate-300">
                            <span className="font-mono">{item.chest || 0}</span>cm
                            {getTrendBadge(item.chest, prevChronoItem?.chest, "cm")}
                          </td>
                          <td className="py-3 px-1.5 text-slate-300">
                            <span className="font-mono">{item.waist || 0}</span>cm
                            {getTrendBadge(item.waist, prevChronoItem?.waist, "cm", true)}
                          </td>
                          <td className="py-3 px-1.5 text-slate-300">
                            <span className="font-mono">{item.arms || 0}</span>cm
                            {getTrendBadge(item.arms, prevChronoItem?.arms, "cm")}
                          </td>
                          <td className="py-3 px-1.5 text-slate-300">
                            <span className="font-mono">{item.thighs || 0}</span>cm
                            {getTrendBadge(item.thighs, prevChronoItem?.thighs, "cm")}
                          </td>
                          <td className="py-3 px-1.5 text-right whitespace-nowrap">
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => handleEditEntry(item)}
                                title="Edit record"
                                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 hover:border-slate-600 transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteEntry(item.id || item._id || "")}
                                title="Delete record"
                                className="p-1 rounded bg-rose-950/30 hover:bg-rose-950/60 text-rose-400 border border-rose-900 hover:border-rose-800 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Mobile view stacked cards */}
                <div className="space-y-4 md:hidden">
                  {sortedHistoryDesc.map((item, index) => {
                    const chronoIndex = sortedHistoryAsc.findIndex(c => c.id === item.id);
                    const prevChronoItem = chronoIndex > 0 ? sortedHistoryAsc[chronoIndex - 1] : undefined;
                    const isLatest = index === 0;

                    return (
                      <div
                        key={item.id || item._id}
                        className={`bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl space-y-3 relative ${
                          isLatest ? "border-l-4 border-l-teal-400" : ""
                        }`}
                      >
                        <div className="flex justify-between items-center pb-2 border-b border-slate-800/50">
                          <span className="font-mono text-slate-350 text-xs font-semibold flex items-center gap-1.5">
                            {isLatest && (
                              <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse flex-shrink-0" />
                            )}
                            {item.date}
                          </span>
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => handleEditEntry(item)}
                              title="Edit record"
                              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 hover:border-slate-600 transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteEntry(item.id || item._id || "")}
                              title="Delete record"
                              className="p-1.5 rounded bg-rose-950/30 hover:bg-rose-950/60 text-rose-400 border border-rose-900 hover:border-rose-800 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-slate-500 block text-[9px] uppercase font-bold">Weight</span>
                            <span className="text-slate-200 font-mono font-bold">{item.weight} kg</span>
                            <span className="inline-block ml-1">{getTrendBadge(item.weight, prevChronoItem?.weight, "kg", true)}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[9px] uppercase font-bold">Body Fat</span>
                            <span className="text-slate-200 font-mono font-bold">{item.bodyFatPercent || 0} %</span>
                            <span className="inline-block ml-1">{getTrendBadge(item.bodyFatPercent, prevChronoItem?.bodyFatPercent, "%", true)}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-2 text-[11px] bg-slate-900/40 p-2 rounded-lg border border-slate-850">
                          <div>
                            <span className="text-slate-500 block text-[8px] uppercase">Chest</span>
                            <span className="text-slate-305 font-mono">{item.chest || 0}cm</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[8px] uppercase">Waist</span>
                            <span className="text-slate-305 font-mono">{item.waist || 0}cm</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[8px] uppercase">Arms</span>
                            <span className="text-slate-305 font-mono">{item.arms || 0}cm</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[8px] uppercase">Thighs</span>
                            <span className="text-slate-305 font-mono">{item.thighs || 0}cm</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: INTERACTIVE FORM & GOAL WEIGHT TRACKER */}
      <div className="space-y-6">
        {/* LOG METRICS FORM CARD */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-sans font-medium tracking-tight text-white mb-1 flex items-center gap-2">
            <Ruler className="w-5 h-5 text-teal-400" />
            {editingId ? "Edit Measurements" : "Log Measurements"}
          </h2>
          <p className="text-xs text-slate-400 mb-6 font-sans">
            {editingId ? "Modify existing data parameters" : "Pinpoint body metrics on your fitness calendar"}
          </p>

          {success && (
            <div className="bg-emerald-950/40 border border-emerald-900 text-emerald-200 text-xs p-3 rounded-lg mb-4 leading-normal font-sans">
              {success}
            </div>
          )}
          {error && (
            <div className="bg-rose-950/40 border border-rose-900 text-rose-200 text-xs p-3 rounded-lg mb-4 leading-normal font-sans">
              {error}
            </div>
          )}

          <form onSubmit={handleSaveMetrics} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                disabled={!!editingId}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono disabled:opacity-50"
              />
              {isDuplicateDate && (
                <div className="text-[10px] text-amber-500 mt-1.5 font-sans leading-relaxed">
                  ⚠️ Existing log found for this date. Committing metrics will update/overwrite that log.
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Weight (kg)</label>
                <input
                  id="weight-input-field"
                  type="number"
                  step="0.1"
                  value={weight || ""}
                  onChange={e => setWeight(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Body Fat (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={bodyFatPercent || ""}
                  onChange={e => setBodyFatPercent(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                />
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-3 space-y-3">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono font-bold">
                Dimension Circumferences
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Chest (cm)</label>
                  <input
                    type="number"
                    value={chest || ""}
                    onChange={e => setChest(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Waist (cm)</label>
                  <input
                    type="number"
                    value={waist || ""}
                    onChange={e => setWaist(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Arms / Biceps (cm)</label>
                  <input
                    type="number"
                    value={arms || ""}
                    onChange={e => setArms(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Thighs (cm)</label>
                  <input
                    type="number"
                    value={thighs || ""}
                    onChange={e => setThighs(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 font-sans">Hips (cm)</label>
                <input
                  type="number"
                  value={hips || ""}
                  onChange={e => setHips(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEditing}
                  disabled={loading}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg py-2 text-xs font-sans font-medium transition-colors border border-slate-700"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="flex-2 w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-bold rounded-lg py-2 px-4 text-xs hover:opacity-95 focus:outline-none disabled:opacity-50 flex items-center justify-center gap-1.5 transition-opacity"
              >
                <Sparkles className="w-4 h-4 flex-shrink-0" />
                {loading ? "Processing..." : editingId ? "Commit Updates" : "Commit Metrics"}
              </button>
            </div>
          </form>
        </div>

        {/* PHASE 3 — GOAL PROGRESS CARD */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800/60 pb-2">
            <h3 className="text-sm font-sans font-semibold text-slate-200 flex items-center gap-2">
              <Scale className="w-4 h-4 text-teal-400" />
              Goal Progress Tracker
            </h3>
            {!isEditingGoal ? (
              <button
                onClick={() => {
                  setGoalInputVal(goalWeight);
                  setIsEditingGoal(true);
                }}
                className="text-[10px] text-teal-400 hover:text-teal-300 font-sans cursor-pointer transition-colors"
                title="Update goal weight target"
              >
                Edit Target
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSaveGoalWeight}
                  className="text-[10px] text-emerald-400 hover:text-emerald-300 font-sans font-semibold transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsEditingGoal(false)}
                  className="text-[10px] text-slate-500 hover:text-slate-400 font-sans transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4 font-sans">
            {isEditingGoal ? (
              <div className="bg-slate-950 p-2 border border-slate-800 rounded-lg">
                <label className="block text-[10px] text-slate-400 mb-1">Target Goal Weight (kg)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={goalInputVal}
                    onChange={e => setGoalInputVal(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 text-xs font-mono py-1 px-2.5 rounded text-white focus:outline-none"
                  />
                  <button
                    onClick={handleSaveGoalWeight}
                    className="bg-teal-500 hover:bg-teal-400 text-slate-950 px-2.5 py-1 rounded text-xs font-semibold"
                  >
                    Set
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-slate-950/40 p-2 border border-slate-850 rounded-lg">
                  <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Current</span>
                  <span className="font-mono font-bold text-slate-200">{currentWeight}kg</span>
                </div>
                <div className="bg-slate-950/40 p-2 border border-slate-850 rounded-lg">
                  <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Target</span>
                  <span className="font-mono font-bold text-teal-400">{goalWeight}kg</span>
                </div>
                <div className="bg-slate-950/40 p-2 border border-slate-850 rounded-lg">
                  <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Gap</span>
                  <span className="font-mono font-bold text-rose-400">
                    {remainingWeightDiff ? `${remainingWeightDiff.toFixed(1)}kg` : "0.0kg"}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Goal Progress Percentage</span>
                <span className="font-mono font-semibold text-emerald-400">{progressPercentage}%</span>
              </div>

              <div className="relative w-full h-2.5 bg-slate-950 rounded-full border border-slate-850 overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>

              <div className="text-[10px] text-slate-500 leading-relaxed pt-1 flex items-start gap-1">
                <Percent className="w-3 h-3 text-slate-400 flex-shrink-0 mt-0.5" />
                <span>
                  {progressPercentage >= 100
                    ? `Brilliant! Target parameter achieved. Weight is at or past your goal of ${goalWeight}kg.`
                    : `${progressPercentage}% of total target journey complete. ${(remainingWeightDiff).toFixed(1)}kg remains to reach goal.`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

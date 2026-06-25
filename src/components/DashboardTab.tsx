import React from "react";
import { 
  Flame, 
  Apple, 
  Droplet, 
  Scale, 
  TrendingUp, 
  Trophy, 
  Plus, 
  Download, 
  ChevronRight,
  Activity,
  AlertTriangle
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend,
  LineChart,
  Line,
  CartesianGrid
} from "recharts";
import { api } from "../services/api";

interface DashboardTabProps {
  metrics: any;
  streaks: any;
  badges: any[];
  workouts: any[];
  foodLogs: any[];
  measurements: any[];
  onAddWater: (amount: number) => void;
  onRefresh: () => void;
}

export default function DashboardTab({ 
  metrics, 
  streaks, 
  badges, 
  workouts, 
  foodLogs, 
  measurements, 
  onAddWater, 
  onRefresh 
}: DashboardTabProps) {
  const [reportType, setReportType] = React.useState("fitness");
  const [reportFormat, setReportFormat] = React.useState("html");

  // Format weekly chart data
  const getLast7DaysData = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });

      // Calculate burned
      const dayWorkouts = workouts.filter(w => w.date === dateStr);
      const burned = dayWorkouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0);

      // Calculate consumed
      const dayFoods = foodLogs.filter(f => f.date === dateStr);
      const consumed = dayFoods.reduce((sum, f) => sum + (f.calories || 0), 0);

      days.push({
        name: dayName,
        Burned: burned,
        Consumed: consumed,
        dayStr: dateStr
      });
    }
    return days;
  };

  const chartData = getLast7DaysData();

  // Format macronutrients chart data
  const getMacroPieData = () => {
    const proteinGrams = metrics?.proteinToday || 0;
    const carbsGrams = metrics?.carbsToday || 0;
    const fatsGrams = metrics?.fatsToday || 0;

    // Convert to typical raw calories: 4kcal/g for Protein & Carbs, 9kcal/g for Fats
    const proteinCal = proteinGrams * 4;
    const carbsCal = carbsGrams * 4;
    const fatsCal = fatsGrams * 9;

    if (proteinCal === 0 && carbsCal === 0 && fatsCal === 0) {
      return [
        { name: "Protein (Pending)", value: 1, color: "#34d399" },
        { name: "Carbohydrates (Pending)", value: 1, color: "#60a5fa" },
        { name: "Fat (Pending)", value: 1, color: "#f87171" }
      ];
    }

    return [
      { name: `Protein (${proteinGrams}g)`, value: proteinCal, color: "#10b981" },
      { name: `Carbs (${carbsGrams}g)`, value: carbsCal, color: "#3b82f6" },
      { name: `Fats (${fatsGrams}g)`, value: fatsCal, color: "#ef4444" }
    ];
  };

  const macroData = getMacroPieData();

  // Export report handler
  const handleExport = () => {
    const downloadUrl = api.getReportURL(reportType, reportFormat);
    // Explicitly open download url
    window.open(downloadUrl, "_blank");
  };

  // Safe percentage helper
  const percentOfGoal = (current: number, target: number) => {
    if (!target) return 0;
    return Math.min(100, Math.round((current / target) * 100));
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Upper Welcome Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-[#111111] p-6 rounded-3xl border border-white/5 gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Fitness Ecosystem Dashboard</h1>
          <p className="text-sm text-slate-400">Track and synthesize your personalized custom workouts and dynamic diet recommendations.</p>
        </div>

        {/* Quick Reports Exporter */}
        <div className="flex flex-wrap items-center gap-2 bg-black/40 p-2 rounded-2xl border border-white/5 w-full lg:w-auto">
          <span className="text-[10px] text-slate-500 font-mono pl-2 tracking-wider">EXPORT:</span>
          <select 
            value={reportType} 
            onChange={(e) => setReportType(e.target.value)}
            className="bg-[#111111] text-xs text-slate-300 border border-white/5 rounded-xl px-2 py-1.5 focus:ring-1 focus:ring-teal-500 focus:outline-none"
          >
            <option value="fitness">Fitness Reports</option>
            <option value="nutrition">Nutrition Logs</option>
            <option value="progress">Measurements Details</option>
          </select>
          <select 
            value={reportFormat} 
            onChange={(e) => setReportFormat(e.target.value)}
            className="bg-[#111111] text-xs text-slate-300 border border-white/5 rounded-xl px-2 py-1.5 focus:ring-1 focus:ring-teal-500 focus:outline-none"
          >
            <option value="html">Printable HTML/PDF</option>
            <option value="csv">Download CSV Struct</option>
          </select>
          <button 
            onClick={handleExport}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950 px-4 py-1.5 rounded-xl text-xs font-extrabold flex items-center space-x-1 transition-colors shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Generate</span>
          </button>
        </div>
      </div>

      {/* Habits & Streaks Cards row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl flex items-center space-x-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="bg-rose-500/10 p-3.5 rounded-2xl text-rose-400 border border-rose-500/10">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 block font-medium">Workout Streak</span>
            <span className="text-2xl font-black text-white block tracking-tight">{streaks?.workoutStreak || 0} Days</span>
            <span className="text-[10px] text-slate-500 font-mono">Last logged: {streaks?.lastWorkoutDate || "Never"}</span>
          </div>
        </div>

        <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl flex items-center space-x-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="bg-teal-500/10 p-3.5 rounded-2xl text-teal-400 border border-teal-500/10">
            <Apple className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 block font-medium">Nutrition Streak</span>
            <span className="text-2xl font-black text-white block tracking-tight">{streaks?.nutritionStreak || 0} Days</span>
            <span className="text-[10px] text-slate-500 font-mono">Last logged: {streaks?.lastNutritionDate || "Never"}</span>
          </div>
        </div>

        <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl flex items-center space-x-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="bg-indigo-500/10 p-3.5 rounded-2xl text-indigo-400 border border-indigo-500/10">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 block font-medium">Badges Earned</span>
            <span className="text-2xl font-black text-white block tracking-tight">{badges?.length || 0} Milestones</span>
            <span className="text-[10px] text-slate-500 font-mono">Check Achievements tab</span>
          </div>
        </div>
      </div>

      {/* CORE DAILY STATISTICS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Burned */}
        <div className="bg-[#111111] border border-white/5 p-5 rounded-3xl space-y-3 relative overflow-hidden">
          <div className="flex justify-between items-center text-rose-450 font-display">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-450">Burned Today</span>
            <Flame className="h-4 w-4 text-rose-500" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-white block font-display tracking-tight">{metrics?.caloriesBurnedToday || 0} kcal</span>
            <div className="w-full bg-white/5 rounded-full h-1.5 mt-3">
              <div className="bg-rose-500 h-1.5 rounded-full" style={{ width: "60%" }}></div>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block font-mono">From logged workouts</span>
          </div>
        </div>

        {/* Consumed */}
        <div className="bg-[#111111] border border-white/5 p-5 rounded-3xl space-y-3 relative overflow-hidden">
          <div className="flex justify-between items-center text-teal-450 font-display">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-450">Consumed Today</span>
            <Apple className="h-4 w-4 text-teal-400" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-white block font-display tracking-tight">{metrics?.caloriesConsumedToday || 0} kcal</span>
            <div className="w-full bg-white/5 rounded-full h-1.5 mt-3">
              <div 
                className="bg-teal-400 h-1.5 rounded-full" 
                style={{ width: `${percentOfGoal(metrics?.caloriesConsumedToday, metrics?.targetCalories)}%` }}
              ></div>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block font-mono">Target limit: {metrics?.targetCalories || 2200} kcal</span>
          </div>
        </div>

        {/* Water Log */}
        <div className="bg-[#111111] border border-white/5 p-5 rounded-3xl space-y-3 relative overflow-hidden">
          <div className="flex justify-between items-center text-blue-400">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-450">Water Intake</span>
            <Droplet className="h-4 w-4 text-blue-400" />
          </div>
          <div>
            <div className="flex justify-between items-baseline">
              <span className="text-2xl font-extrabold text-white tracking-tight font-display">{metrics?.waterToday || 0} ml</span>
              <span className="text-[10px] text-slate-500 font-mono">Goal: 2500ml</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1.5 mt-2.5 mb-3">
              <div 
                className="bg-blue-400 h-1.5 rounded-full" 
                style={{ width: `${percentOfGoal(metrics?.waterToday, 2500)}%` }}
              ></div>
            </div>
            {/* Quick logs buttons */}
            <div className="flex space-x-2">
              <button 
                onClick={() => onAddWater(250)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-[10px] py-1.5 text-blue-300 font-bold border border-white/5 rounded-xl transition-all flex items-center justify-center space-x-1"
              >
                <Plus className="h-3 w-3 text-blue-400" />
                <span>+250ml</span>
              </button>
              <button 
                onClick={() => onAddWater(500)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-[10px] py-1.5 text-blue-300 font-bold border border-white/5 rounded-xl transition-all flex items-center justify-center space-x-1"
              >
                <Plus className="h-3 w-3 text-blue-400" />
                <span>+500ml</span>
              </button>
            </div>
          </div>
        </div>

        {/* Current Weight */}
        <div className="bg-[#111111] border border-white/5 p-5 rounded-3xl space-y-3 relative overflow-hidden">
          <div className="flex justify-between items-center text-purple-400">
            <span className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-450">Current Weight</span>
            <Scale className="h-4 w-4 text-purple-400" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-white block font-display tracking-tight">{metrics?.weight || "--"} kg</span>
            <div className="w-full bg-white/5 rounded-full h-1.5 mt-3">
              <div className="bg-purple-500 h-1.5 rounded-full" style={{ width: "100%" }}></div>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block font-mono">Logged: {measurements.length} records</span>
          </div>
        </div>
      </div>

      {/* VISUAL CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly calories chart */}
        <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-md font-bold text-white tracking-tight">Workout & Diet Consistency</h3>
              <p className="text-xs text-slate-500">Daily calorie offset logs (Last 7 Days)</p>
            </div>
            <div className="flex space-x-4 text-[11px] font-mono">
              <div className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 bg-teal-400 rounded-sm"></span>
                <span className="text-slate-400">Consumed</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 bg-rose-500 rounded-sm"></span>
                <span className="text-slate-400">Burned</span>
              </div>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#111111", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px", color: "#f8fafc" }}
                  cursor={{ fill: "rgba(255,255,255,0.02)" }}
                />
                <Bar dataKey="Consumed" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Burned" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Macro Distributions */}
        <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-white tracking-tight">Macronutrients Today</h3>
            <p className="text-xs text-slate-500">Percent distribution of today's logged nutrition</p>
          </div>

          {metrics?.proteinToday === 0 && metrics?.carbsToday === 0 && metrics?.fatsToday === 0 ? (
            <div className="text-center py-6 text-slate-500 flex flex-col items-center space-y-2">
              <AlertTriangle className="h-8 w-8 text-amber-500/60" />
              <p className="text-xs font-medium">No meals logged for today.</p>
              <p className="text-[10px] text-slate-600">Macro details will build automatically as you log lunches or snacks.</p>
            </div>
          ) : (
            <div className="h-44 my-2 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={macroData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {macroData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color === "#10b981" ? "#14b8a6" : entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "#111111", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px", color: "#f8fafc" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col justify-center items-center pointer-events-none">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest font-mono">Total</span>
                <span className="text-lg font-black text-white">
                  {Math.round((metrics?.proteinToday || 0) * 4 + (metrics?.carbsToday || 0) * 4 + (metrics?.fatsToday || 0) * 9)} kcal
                </span>
              </div>
            </div>
          )}

          {/* Legends */}
          <div className="space-y-2 border-t border-white/5 pt-4">
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-teal-500 rounded-full"></span>
                <span className="text-slate-400">Protein ({metrics?.proteinToday || 0}g)</span>
              </div>
              <span className="font-bold text-slate-200 font-mono text-[11px]">{metrics?.proteinToday ? Math.round(((metrics.proteinToday * 4) / ((metrics.proteinToday * 4) + (metrics.carbsToday * 4) + (metrics.fatsToday * 9))) * 100) : 0}%</span>
            </div>
            
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-slate-400">Carbs ({metrics?.carbsToday || 0}g)</span>
              </div>
              <span className="font-bold text-slate-200 font-mono text-[11px]">{metrics?.carbsToday ? Math.round(((metrics.carbsToday * 4) / ((metrics.proteinToday * 4) + (metrics.carbsToday * 4) + (metrics.fatsToday * 9))) * 100) : 0}%</span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                <span className="text-slate-400">Fats ({metrics?.fatsToday || 0}g)</span>
              </div>
              <span className="font-bold text-slate-200 font-mono text-[11px]">{metrics?.fatsToday ? Math.round(((metrics.fatsToday * 9) / ((metrics.proteinToday * 4) + (metrics.carbsToday * 4) + (metrics.fatsToday * 9))) * 100) : 0}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Display Unlockable badges summary */}
      <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl space-y-4 font-sans">
        <h4 className="text-md font-bold text-white tracking-tight flex items-center space-x-2">
          <span>Earned Milestone Badges & Level Rewards</span>
        </h4>
        
        {badges.length === 0 ? (
          <div className="p-8 bg-black/20 rounded-2xl border border-dashed border-white/5 text-center text-slate-500 text-xs">
            <span>No achievements unlocked yet. Log standard workouts, daily diet checklists, or weights logs to unlock high-XP reward badges!</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {badges.map((b: any, index: number) => {
              return (
                <div 
                  key={index} 
                  className="bg-[#161616] p-4 rounded-2xl border border-white/5 text-center flex flex-col items-center justify-center space-y-2 hover:border-teal-500/20 transition-all group"
                >
                  <div className="w-10 h-10 bg-teal-500/10 text-teal-450 rounded-xl flex items-center justify-center font-bold border border-teal-500/10 group-hover:bg-teal-500/20 transition-all">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div className="leading-tight">
                    <span className="text-xs font-bold text-white block truncate w-full">{b.name}</span>
                    <span className="text-[10px] text-slate-500 block truncate w-full mt-0.5">{b.description}</span>
                  </div>
                  <span className="text-[9px] bg-white/5 font-mono text-teal-400 px-2 py-0.5 rounded-lg border border-white/5 font-bold">
                    +{b.xpReward || 100} XP
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}

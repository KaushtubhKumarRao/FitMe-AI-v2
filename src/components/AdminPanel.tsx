import React from "react";
import { 
  ShieldCheck, 
  Users, 
  Dumbbell, 
  Apple, 
  Plus, 
  Trash2, 
  TrendingUp, 
  Database,
  BarChart,
  Grid
} from "lucide-react";
import { api } from "../services/api";

interface AdminPanelProps {
  user: any;
}

export default function AdminPanel({ user }: AdminPanelProps) {
  const [stats, setStats] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  // Admin exercise form states
  const [exName, setExName] = React.useState("");
  const [exCategory, setExCategory] = React.useState("Weight Training");
  const [exIntensity, setExIntensity] = React.useState("Medium");
  const [exMet, setExMet] = React.useState("6.5");

  // Admin food form states
  const [foodName, setFoodName] = React.useState("");
  const [foodCal, setFoodCal] = React.useState("");
  const [foodPro, setFoodPro] = React.useState("");
  const [foodFat, setFoodFat] = React.useState("");
  const [foodCarb, setFoodCarb] = React.useState("");

  const categories = [
    "Running", "Walking", "Cycling", "Swimming", "Weight Training", 
    "Yoga", "HIIT", "Cardio", "CrossFit", "Home Workout", "Custom Workout"
  ];

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.getAdminStats();
      setStats(res);
    } catch (err: any) {
      setErrorMsg("Failed to retrieve administrator telemetry: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (user?.isAdmin) {
      fetchStats();
    }
  }, [user]);

  // Insert Exercise
  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim() || !exMet) return;
    try {
      await api.addAdminExercise({
        name: exName,
        category: exCategory,
        intensity: exIntensity,
        metValue: Number(exMet)
      });
      setSuccessMsg(`"${exName}" added to the platform kinematic library.`);
      setExName("");
      setExMet("6.5");
      fetchStats();
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Insert Food
  const handleAddFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim() || !foodCal) return;
    try {
      await api.addAdminFood({
        name: foodName,
        calories: Number(foodCal),
        protein: Number(foodPro || 0),
        fat: Number(foodFat || 0),
        carbs: Number(foodCarb || 0)
      });
      setSuccessMsg(`"${foodName}" successfully seeded into global food database.`);
      setFoodName("");
      setFoodCal("");
      setFoodPro("");
      setFoodFat("");
      setFoodCarb("");
      fetchStats();
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  if (!user?.isAdmin) {
    return (
      <div className="bg-[#111111] border border-white/5 p-8 rounded-3xl text-center text-rose-455 space-y-3.5 max-w-sm mx-auto shadow-xl">
        <ShieldCheck className="h-10 w-10 mx-auto text-rose-500 animate-pulse" />
        <h4 className="text-md font-bold tracking-tight text-white">Access Forbidden</h4>
        <p className="text-xs text-slate-500 font-sans">This master panel is restricted exclusively for verified system administrators.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Title */}
      <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl flex items-center space-x-3.5 shadow-md">
        <ShieldCheck className="h-6 w-6 text-teal-400" />
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white font-display">Verified Administrator Management Suite</h2>
          <p className="text-xs text-slate-500 font-sans mt-0.5">Monitor registrations, seed dynamic USDA databases, and manage kinematic calorie MET mappings.</p>
        </div>
      </div>

      {successMsg && (
        <div className="bg-teal-900/40 border border-teal-500/20 p-3.5 rounded-2xl text-teal-400 text-xs font-sans">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-950/40 border border-rose-500/20 p-3.5 rounded-2xl text-rose-400 text-xs font-sans">
          {errorMsg}
        </div>
      )}

      {/* ADMIN STATISTICS ROW */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-[#111111] border border-white/5 p-4 rounded-2xl text-center shadow-sm">
          <Users className="h-5 w-5 text-teal-400 mx-auto mb-1.5" />
          <span className="text-[10px] text-slate-500 block font-mono uppercase tracking-wider">USERS</span>
          <span className="text-lg font-bold text-white mt-1 block">{stats?.usersCount || 0} Accounts</span>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4 rounded-2xl text-center shadow-sm">
          <Dumbbell className="h-5 w-5 text-[#818cf8] mx-auto mb-1.5" />
          <span className="text-[10px] text-slate-500 block font-mono uppercase tracking-wider">WORKOUTS</span>
          <span className="text-lg font-bold text-white mt-1 block">{stats?.workoutsCount || 0} Saved</span>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4 rounded-2xl text-center shadow-sm">
          <Apple className="h-5 w-5 text-rose-400 mx-auto mb-1.5" />
          <span className="text-[10px] text-slate-500 block font-mono uppercase tracking-wider">DIARY</span>
          <span className="text-lg font-bold text-white mt-1 block">{stats?.foodsCount || 0} Entries</span>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4 rounded-2xl text-center shadow-sm">
          <Database className="h-5 w-5 text-[#c084fc] mx-auto mb-1.5" />
          <span className="text-[10px] text-slate-500 block font-mono uppercase tracking-wider">PRELOADS</span>
          <span className="text-lg font-bold text-white mt-1 block">{stats?.customExercisesCount || 0} Types</span>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4 rounded-2xl text-center shadow-sm md:col-span-1 col-span-2">
          <Database className="h-5 w-5 text-yellow-500 mx-auto mb-1.5" />
          <span className="text-[10px] text-slate-500 block font-mono uppercase tracking-wider">MASTER</span>
          <span className="text-lg font-bold text-white mt-1 block">{stats?.customFoodDbCount || 0} Foods</span>
        </div>
      </div>

      {/* DATA INSERTERS SPLIT SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Exercise seeder */}
        <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl shadow-lg space-y-4">
          <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-widest flex items-center space-x-1.5">
            <Plus className="h-4 w-4 text-teal-400" />
            <span>Seed Exercise Kinematic Library</span>
          </h3>

          <form onSubmit={handleAddExercise} className="space-y-4 text-xs font-sans">
            <div className="space-y-1.5">
              <label className="block text-slate-450 font-semibold text-[11px]">Exercise Name *</label>
              <input 
                type="text" value={exName} onChange={(e) => setExName(e.target.value)} placeholder="e.g. Kettlebell Snatch, Battle Ropes" required
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5 col-span-2">
                <label className="block text-slate-450 font-semibold text-[11px]">Category</label>
                <select 
                  value={exCategory} onChange={(e) => setExCategory(e.target.value)}
                  className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 font-sans"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-slate-455 font-semibold text-[11px]">MET Value</label>
                <input 
                  type="number" step="0.1" value={exMet} onChange={(e) => setExMet(e.target.value)} required
                  className="w-full bg-black/40 border border-white/5 rounded-2xl px-3 py-2.5 text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 font-sans"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="mt-2.5 w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-2.5 rounded-2xl text-xs transition-all cursor-pointer font-sans"
            >
              Seed Custom Exercise
            </button>
          </form>
        </div>

        {/* Food seeder */}
        <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl shadow-lg space-y-4">
          <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-widest flex items-center space-x-1.5">
            <Plus className="h-4 w-4 text-teal-400" />
            <span>Seed Food Nutrition Database</span>
          </h3>

          <form onSubmit={handleAddFood} className="space-y-4 text-xs font-sans">
            <div className="space-y-1.5">
              <label className="block text-slate-450 font-semibold text-[11px]">Ingredient or Food Item name *</label>
              <input 
                type="text" value={foodName} onChange={(e) => setFoodName(e.target.value)} placeholder="e.g. Ground Beef (80/20 raw cooked), Blueberries raw" required
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div className="space-y-1.5">
                <label className="block text-slate-455 font-semibold text-[11px]">Calories *</label>
                <input 
                  type="number" value={foodCal} onChange={(e) => setFoodCal(e.target.value)} placeholder="kcal" required
                  className="w-full bg-black/40 border border-white/5 rounded-2xl px-3 py-2.5 text-slate-200 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-slate-455 font-semibold text-[11px]">Protein (g)</label>
                <input 
                  type="number" value={foodPro} onChange={(e) => setFoodPro(e.target.value)} placeholder="g"
                  className="w-full bg-black/40 border border-white/5 rounded-2xl px-3 py-2.5 text-slate-200 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-slate-455 font-semibold text-[11px]">Carbs (g)</label>
                <input 
                  type="number" value={foodCarb} onChange={(e) => setFoodCarb(e.target.value)} placeholder="g"
                  className="w-full bg-black/40 border border-white/5 rounded-2xl px-3 py-2.5 text-slate-200 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-slate-455 font-semibold text-[11px]">Fat (g)</label>
                <input 
                  type="number" value={foodFat} onChange={(e) => setFoodFat(e.target.value)} placeholder="g"
                  className="w-full bg-black/40 border border-white/5 rounded-2xl px-3 py-2.5 text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="mt-2.5 w-full bg-[#1e1b4b] hover:bg-[#312e81] text-indigo-200 font-bold py-2.5 rounded-2xl text-xs transition-all border border-indigo-500/10 cursor-pointer font-sans"
            >
              Seed Master Ingredient
            </button>
          </form>
        </div>
      </div>

      {/* USERS LIST TABLE */}
      <div className="bg-[#111111] border border-white/5 rounded-3xl p-6 space-y-4">
        <h3 className="text-md font-bold tracking-tight text-white font-display">Registered FitMe Users</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-white/5">
            <thead>
              <tr className="text-slate-500">
                <th className="py-3 font-semibold pb-3 font-mono text-[10px] uppercase tracking-wider">User Details</th>
                <th className="font-semibold font-mono text-[10px] uppercase tracking-wider">Fitness Goal</th>
                <th className="font-semibold font-mono text-[10px] uppercase tracking-wider">Experience Level</th>
                <th className="font-semibold font-mono text-[10px] uppercase tracking-wider">Authentication Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300 font-sans">
              {stats?.usersList && stats.usersList.map((usr: any) => (
                <tr key={usr.id} className="hover:bg-black/30 transition-colors">
                  <td className="py-3 font-semibold">
                    <span className="block text-slate-200 font-semibold">{usr.name}</span>
                    <span className="text-[11px] text-slate-550 font-mono italic">{usr.email}</span>
                  </td>
                  <td className="text-slate-400">{usr.fitnessGoal}</td>
                  <td>
                    <span className="bg-black/40 border border-white/5 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-teal-400">
                      {usr.experienceLevel || "Beginner"}
                    </span>
                  </td>
                  <td>
                    {usr.isAdmin ? (
                      <span className="text-teal-400 bg-teal-500/10 border border-teal-500/15 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono">ADMIN ACCESS</span>
                    ) : (
                      <span className="text-slate-500 font-mono">Standard</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

import React from "react";
import { 
  Apple, 
  Plus, 
  Trash2, 
  Search, 
  Utensils, 
  Sparkles, 
  Calendar, 
  X,
  AlertCircle
} from "lucide-react";
import { api } from "../services/api";

interface NutritionDiaryProps {
  foodLogs: any[];
  user: any;
  onRefresh: () => void;
}

export default function NutritionDiary({ foodLogs, user, onRefresh }: NutritionDiaryProps) {
  const [successMsg, setSuccessMsg] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  // Form togglers
  const [showAddForm, setShowAddForm] = React.useState(false);

  // Form states
  const [category, setCategory] = React.useState<"Breakfast" | "Lunch" | "Dinner" | "Snacks">("Breakfast");
  const [foodName, setFoodName] = React.useState("");
  const [calories, setCalories] = React.useState("");
  const [protein, setProtein] = React.useState("");
  const [fat, setFat] = React.useState("");
  const [carbs, setCarbs] = React.useState("");
  const [sodium, setSodium] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().split("T")[0]);

  // Search states
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<any[]>([]);

  // Trigger search
  React.useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      try {
        const results = await api.searchFoods(searchQuery);
        setSearchResults(results || []);
      } catch (err) {
        console.error("Food search error", err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Select searched food
  const handleSelectFood = (item: any) => {
    setFoodName(item.name);
    setCalories(String(item.calories));
    setProtein(String(item.protein));
    setFat(String(item.fat));
    setCarbs(String(item.carbs));
    if (item.sodium) setSodium(String(item.sodium));
    setSearchResults([]);
    setSearchQuery("");
  };

  // Submit food log
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim() || !calories) {
      setErrorMsg("Please enter a food name and estimated calories.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      await api.logFood({
        category,
        foodName,
        calories: Number(calories),
        protein: Number(protein || 0),
        fat: Number(fat || 0),
        carbs: Number(carbs || 0),
        sodium: Number(sodium || 0),
        date
      });

      setSuccessMsg(`"${foodName}" successfully logged to ${category}!`);
      // Reset fields
      setFoodName("");
      setCalories("");
      setProtein("");
      setFat("");
      setCarbs("");
      setSodium("");
      setShowAddForm(false);
      onRefresh();

      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg("Failed to save entry: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete food log
  const handleDeleteLog = async (id: string) => {
    try {
      await api.deleteFoodLog(id);
      setSuccessMsg("Food log removed.");
      onRefresh();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete item");
    }
  };

  // Group logs for rendering
  const getLogsByCategory = (cat: string) => {
    return foodLogs.filter(f => f.category === cat && f.date === date);
  };

  const mealGroups = ["Breakfast", "Lunch", "Dinner", "Snacks"] as const;

  // Calculate totals stats for selected date
  const filteredLogsToday = foodLogs.filter(f => f.date === date);
  const totalCal = filteredLogsToday.reduce((sum, f) => sum + (f.calories || 0), 0);
  const totalPro = filteredLogsToday.reduce((sum, f) => sum + (f.protein || 0), 0);
  const totalFat = filteredLogsToday.reduce((sum, f) => sum + (f.fat || 0), 0);
  const totalCar = filteredLogsToday.reduce((sum, f) => sum + (f.carbs || 0), 0);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Title block with Date switcher */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[#111111] p-6 rounded-3xl border border-white/5 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center space-x-2.5 font-display tracking-tight">
            <Apple className="h-5 w-5 text-teal-400" />
            <span>Food Logging & Nutrition Diary</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-sans">Search ingredients, trace micro nutrients, and align dietary intake against personal budgets.</p>
        </div>

        {/* Date tracker and Form toggle */}
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <input 
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-[#161616] text-xs text-slate-200 border border-white/5 rounded-2xl px-3.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-mono"
          />

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4.5 py-2.5 rounded-2xl text-xs flex items-center space-x-1.5 transition-all ml-auto md:ml-0 cursor-pointer shadow-sm"
          >
            {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{showAddForm ? "Close Form" : "Log Food Entry"}</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="bg-teal-900/40 border border-teal-500/20 p-3.5 rounded-2xl text-teal-400 text-xs">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-950/40 border border-rose-500/20 p-3.5 rounded-2xl text-rose-400 text-xs">
          {errorMsg}
        </div>
      )}

      {/* DETAILED DAILY PROGRESS FOR TARGET DATE */}
      <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl space-y-4 shadow-md">
        <span className="text-[10px] tracking-widest font-bold text-slate-550 font-mono block uppercase">DAILY LOGS ACCOUNT SUMMARY: {new Date(date).toLocaleDateString("en-US", { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}</span>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1">
          <div className="bg-black/40 border border-white/5 p-4 rounded-2xl text-center">
            <span className="text-[9px] text-slate-500 font-bold block uppercase tracking-wider">Calories Intake</span>
            <span className="text-xl font-bold text-white block mt-1">{totalCal} kcal</span>
            <span className="text-[9px] text-slate-600 font-sans mt-0.5 block">Target Limit: {user?.tdee || 2000} kcal</span>
          </div>

          <div className="bg-black/40 p-4 rounded-2xl border border-teal-500/10 text-center">
            <span className="text-[9px] text-teal-400 font-bold block uppercase tracking-wider">Macros Protein</span>
            <span className="text-xl font-bold text-teal-405 block mt-1">{totalPro}g</span>
            <span className="text-[9px] text-slate-650 font-sans mt-0.5 block">Daily Goal: {user?.weight ? Math.round(user.weight * 1.8) : 120}g</span>
          </div>

          <div className="bg-black/40 p-4 rounded-2xl border border-[#3b82f6]/10 text-center">
            <span className="text-[9px] text-blue-400 font-bold block uppercase tracking-wider">Carb Load</span>
            <span className="text-xl font-bold text-blue-405 block mt-1">{totalCar}g</span>
            <span className="text-[9px] text-slate-650 font-sans mt-0.5 block">Fiber: {filteredLogsToday.reduce((sum, f) => sum + (f.fiber || 0), 0)}g</span>
          </div>

          <div className="bg-black/40 p-4 rounded-2xl border border-rose-500/10 text-center font-semibold">
            <span className="text-[9px] text-rose-400 font-bold block uppercase tracking-wider">Lipid Fats</span>
            <span className="text-xl font-bold text-rose-455 block mt-1">{totalFat}g</span>
            <span className="text-[9px] text-slate-650 font-sans mt-0.5 block font-normal">Sodium: {filteredLogsToday.reduce((sum, f) => sum + (f.sodium || 0), 0)} mg</span>
          </div>
        </div>
      </div>

      {/* POPULATE LOG FOOD FORM */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-[#111111] border border-white/5 p-6 rounded-3xl space-y-5 shadow-xl">
          <h3 className="text-xs font-bold text-teal-400 uppercase tracking-widest font-mono">Log Food Diary Nutrient Entry</h3>
          
          {/* SEARCH DATABASE AUTOFILL */}
          <div className="space-y-1.5 relative">
            <label className="block text-xs font-semibold text-slate-400">Quick-Search Nutrition Database</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input 
                type="text"
                placeholder="Search food: Chicken breast, brown rice, broccoli..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-black/40 border border-white/5 pl-10 pr-4 py-2.5 text-xs rounded-2xl text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            {/* Results selection modal overlay */}
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-15 bg-[#111111] border border-white/10 rounded-2xl max-h-56 overflow-y-auto z-40 shadow-xl divide-y divide-white/5">
                {searchResults.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => handleSelectFood(item)}
                    className="w-full text-left px-4 py-3 hover:bg-black/40 text-xs text-slate-200 transition-colors flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-semibold">{item.name}</span>
                    <span className="text-teal-400 bg-teal-500/10 border border-teal-500/15 px-2 py-0.5 rounded font-mono text-[10px]">
                      {item.calories} kcal | P:{item.protein}g C:{item.carbs}g F:{item.fat}g
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            
            {/* Food Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Food Item name</label>
              <input
                type="text"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                placeholder="Chicken Breast (150g)"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                required
              />
            </div>

            {/* Meal Category */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Meal Session Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              >
                <option value="Breakfast">Breakfast Group</option>
                <option value="Lunch">Lunch Group</option>
                <option value="Dinner">Dinner Group</option>
                <option value="Snacks">Snacks Group</option>
              </select>
            </div>

            {/* Calories */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Calories (kcal)</label>
              <input
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="250"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                required
              />
            </div>

            {/* Protein */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Protein (g)</label>
              <input
                type="number"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                placeholder="25"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            {/* Carbohydrates */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Carbohydrates (g)</label>
              <input
                type="number"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                placeholder="15"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            {/* Fat */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Fat (g)</label>
              <input
                type="number"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                placeholder="5"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setFoodName("");
              }}
              className="px-4 py-2 border border-white/5 hover:bg-[#161616] text-slate-305 text-xs font-bold rounded-2xl transition-all cursor-pointer font-sans"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs px-5 py-2 rounded-2xl font-bold transition-all cursor-pointer font-sans disabled:bg-teal-800"
            >
              Log Nutrient Entry
            </button>
          </div>
        </form>
      )}

      {/* CHANNELS ACCORDION BY MEAL GROUP CATEGORY */}
      <div className="space-y-5">
        {mealGroups.map((group) => {
          const logs = getLogsByCategory(group);
          const mealSessionCal = logs.reduce((sum, f) => sum + (f.calories || 0), 0);
          return (
            <div key={group} className="bg-[#111111] border border-white/5 rounded-3xl p-6 space-y-4 shadow-sm">
              
              {/* Header block with total check */}
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <div className="flex items-center space-x-2.5">
                  <Utensils className="h-4 w-4 text-teal-400" />
                  <span className="text-sm font-bold text-slate-200 tracking-tight">{group} session</span>
                </div>
                <span className="text-xs font-mono font-bold bg-black/40 text-teal-400 border border-teal-500/10 px-2.5 py-1 rounded-xl">
                  {mealSessionCal} kcal total
                </span>
              </div>

              {/* logs rendering */}
              {logs.length === 0 ? (
                <p className="text-xs text-slate-550 italic py-1 font-sans">No items registered under {group.toLowerCase()} for today.</p>
              ) : (
                <div className="space-y-2.5">
                  {logs.map((log) => (
                    <div 
                      key={log.id} 
                      className="bg-black/20 px-4 py-3 rounded-2xl border border-white/5 flex items-center justify-between hover:border-teal-500/15 hover:bg-black/40 transition-all"
                    >
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-slate-200 block">{log.foodName}</span>
                        <div className="flex space-x-2 text-[10px] text-slate-500 font-mono">
                          <span>Protein: <strong className="text-slate-350">{log.protein || 0}g</strong></span>
                          <span>•</span>
                          <span>Carbs: <strong className="text-slate-350">{log.carbs || 0}g</strong></span>
                          <span>•</span>
                          <span>Fat: <strong className="text-slate-350">{log.fat || 0}g</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3.5">
                        <span className="text-xs font-bold text-teal-400 font-mono">
                          +{log.calories || 0} kcal
                        </span>
                        <button
                          onClick={() => handleDeleteLog(log.id)}
                          className="text-slate-500 hover:text-rose-450 p-1.5 rounded-lg hover:bg-black/40 transition-all cursor-pointer"
                          title="Remove log entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          );
        })}
      </div>

    </div>
  );
}

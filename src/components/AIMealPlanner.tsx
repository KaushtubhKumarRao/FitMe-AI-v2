import React from "react";
import { 
  Sparkles, 
  Trash2, 
  Calendar, 
  Check, 
  Apple, 
  Utensils, 
  RefreshCw, 
  Info,
  Layers
} from "lucide-react";
import { api } from "../services/api";

interface AIMealPlannerProps {
  user: any;
  mealPlans: any[];
  onRefresh: () => void;
}

export default function AIMealPlanner({ user, mealPlans, onRefresh }: AIMealPlannerProps) {
  const [loading, setLoading] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");

  // Plan parameters
  const [dietaryPreference, setDietaryPreference] = React.useState(user?.dietaryPreference || "Non-Vegetarian");
  const [targetCalories, setTargetCalories] = React.useState(String(user?.tdee || "2000"));
  const [restrictions, setRestrictions] = React.useState("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await api.generateMealPlan({
        dietaryPreference,
        targetCalories: Number(targetCalories),
        restrictions
      });

      if (res && res.plan) {
        setSuccessMsg(res.isMock 
          ? "No live API key: Loaded high-protein standard meal recommendation template. Set your secrets to try live AI generations!" 
          : "Delicious Gemini AI Meal Recommendation compiled and saved to database!"
        );
        onRefresh();
      }
    } catch (err: any) {
      setErrorMsg("Failed to generate macro recommendation: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    try {
      await api.deleteMealPlan(id);
      setSuccessMsg("Plan removed successfully.");
      onRefresh();
    } catch (err: any) {
      setErrorMsg("Error: " + err.message);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title head */}
      <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl space-y-1.5 shadow-sm">
        <h2 className="text-xl font-bold text-white flex items-center space-x-2.5 font-display tracking-tight">
          <Sparkles className="h-5 w-5 text-teal-400" />
          <span>AI Meal Recommendation System</span>
        </h2>
        <p className="text-xs text-slate-500 font-sans">
          Generate complete macronutrient targeted menus (Breakfast, Lunch, Dinner, Snack foods) customized to your personal diet restrictions and BMR standards.
        </p>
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

      {/* PARAMETERS INPUT PANEL */}
      <form onSubmit={handleGenerate} className="bg-[#111111] border border-white/5 p-6 rounded-3xl shadow-xl space-y-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Select Nutrition Targets</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Diet style selection */}
          <div className="space-y-1.5">
            <label className="block text-xs text-slate-400 font-semibold">Dietary Style Preference</label>
            <select
              value={dietaryPreference}
              onChange={(e) => setDietaryPreference(e.target.value)}
              className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
            >
              <option value="Non-Vegetarian">Non-Vegetarian (Standard)</option>
              <option value="Vegetarian">Vegetarian (No meat)</option>
              <option value="Vegan">Vegan (Plant based only)</option>
              <option value="Keto">Keto (High lipid fats, near-zero carbs)</option>
              <option value="High Protein">High Protein Focus</option>
              <option value="Low Carb">Low Carbohydrates Split</option>
            </select>
          </div>

          {/* Daily calories target */}
          <div className="space-y-1.5">
            <label className="block text-xs text-slate-400 font-semibold">Daily Calories Target limit (kcal)</label>
            <input
              type="number"
              value={targetCalories}
              onChange={(e) => setTargetCalories(e.target.value)}
              placeholder="e.g. 2000"
              className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
            />
            <span className="text-[10px] text-slate-500 block">Your calculated TDEE requirement is around {user?.tdee || 2000} kcal/day</span>
          </div>
        </div>

        {/* Exclusions */}
        <div className="space-y-1.5">
          <label className="block text-xs text-slate-400 font-semibold">Allergies / Special Ingredient Exclusions / Preferences</label>
          <input
            type="text"
            value={restrictions}
            onChange={(e) => setRestrictions(e.target.value)}
            placeholder="e.g. Peanut allergy, lactose intolerant, gluten free, love avocados"
            className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-teal-500 hover:bg-teal-400 disabled:bg-[#161616] disabled:text-slate-550 text-slate-950 font-extrabold text-xs py-3 rounded-2xl transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-slate-950" />
              <span>Gemini is Formulating Recipes...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-slate-950" />
              <span>Compile AI Diet Recommendations</span>
            </>
          )}
        </button>
      </form>

      {/* SAVED MEAL PLANS */}
      <div className="space-y-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center space-x-1.5">
          <Layers className="h-4 w-4 text-teal-400" />
          <span>Your Active saved Meal recommendations</span>
        </h3>

        {mealPlans.length === 0 ? (
          <div className="bg-[#111111] border border-white/5 rounded-3xl p-10 text-center text-slate-405">
            <Sparkles className="h-8 w-8 text-teal-500/20 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-300">No AI meal recommendations compiled yet.</p>
            <p className="text-xs text-slate-550 mt-1.5 max-w-sm mx-auto leading-relaxed">Input target preferences and trigger the analyzer for breakfast and dinner boards.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {mealPlans.map((plan, planIdx) => (
              <div key={plan.id} className="bg-[#111111] border border-white/5 rounded-3xl p-6 shadow-xl space-y-4">
                
                {/* Board metadata info */}
                <div className="flex justify-between items-start border-b border-white/5 pb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[9px] bg-teal-500/10 text-teal-400 font-bold font-mono px-2 py-0.5 border border-teal-500/15 rounded-full uppercase">
                        RECIPE BOARD #{mealPlans.length - planIdx}
                      </span>
                      <span className="text-xs text-slate-555 font-mono">Created: {new Date(plan.createdAt).toLocaleDateString()}</span>
                    </div>
                    <span className="text-base font-bold text-white block mt-1.5 font-display tracking-tight">
                      {plan.dietType} Daily Routine Suggestions
                    </span>
                  </div>

                  <button
                    onClick={() => handleDeletePlan(plan.id)}
                    className="p-1.5 bg-black/40 border border-white/5 text-slate-500 hover:text-rose-450 hover:bg-black/80 rounded-xl transition-all cursor-pointer"
                    title="Remove board"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 4 meals row structure */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {plan.meals && plan.meals.map((m: any, mIdx: number) => (
                    <div key={mIdx} className="bg-black/30 p-4 border border-white/5 rounded-2xl space-y-3.5 hover:border-teal-500/15 transition-all flex flex-col justify-between">
                      <div className="space-y-1">
                        <span className="text-[9px] font-bold text-teal-400 uppercase tracking-widest font-mono">
                          {m.category || "Meal Option"}
                        </span>
                        <h4 className="text-xs font-bold text-slate-100 leading-tight block mt-0.5">{m.name}</h4>
                        {m.description && (
                          <p className="text-[11px] text-slate-500 leading-normal italic mt-1 font-sans">“{m.description}”</p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-white/5 mt-1.5">
                        <div className="flex justify-between items-baseline mb-1.5">
                          <span className="text-[10px] text-slate-500 font-bold uppercase font-mono">Energy:</span>
                          <span className="text-xs text-teal-400 font-extrabold font-mono">{m.calories || 0} kcal</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-[9px] text-slate-400 font-mono text-center bg-black/40 border border-white/5 p-1.5 rounded-xl">
                          <div>
                            <span className="block text-slate-600 font-bold text-[8px]">PRO</span>
                            <span className="font-bold text-slate-300">{m.protein || 0}g</span>
                          </div>
                          <div>
                            <span className="block text-slate-600 font-bold text-[8px]">CARB</span>
                            <span className="font-bold text-slate-300">{m.carbs || 0}g</span>
                          </div>
                          <div>
                            <span className="block text-slate-600 font-bold text-[8px]">FAT</span>
                            <span className="font-bold text-slate-300">{m.fat || 0}g</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

import React, { useState } from "react";
import { FoodLog, UserProfile, USDAFoodResult } from "../types";
import { api } from "../services/api";
import { Search, Plus, Trash2, Apple, Flame, ChevronRight, Sparkles, Edit2, Loader2 } from "lucide-react";
import { ConfirmModal } from "./ConfirmModal";

interface NutritionSectionProps {
  user: UserProfile;
  foodLogs: FoodLog[];
  onRefresh: () => void;
}

export const NutritionSection: React.FC<NutritionSectionProps> = ({ user, foodLogs, onRefresh }) => {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<USDAFoodResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [logLoading, setLogLoading] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState("Breakfast");
  const [selectedServings, setSelectedServings] = useState<Record<string, number>>({});
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Confirmation modal state
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [logToDelete, setLogToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit Food Log modal states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingFoodLog, setEditingFoodLog] = useState<FoodLog | null>(null);
  const [editMealType, setEditMealType] = useState("Breakfast");
  const [editDate, setEditDate] = useState("");
  const [editFoods, setEditFoods] = useState<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    servings: number;
    servingSize?: string;
  }[]>([]);
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState("");
  const [overrideManual, setOverrideManual] = useState(false);
  const [calculatingIndices, setCalculatingIndices] = useState<Record<number, boolean>>({});

  const handleAutoCalculate = async (idx: number) => {
    const food = editFoods[idx];
    if (!food.name?.trim()) {
      setEditError("Please enter a food name first.");
      return;
    }

    setCalculatingIndices(prev => ({ ...prev, [idx]: true }));
    setEditError("");

    try {
      const res = await api.foodLogs.calculateNutrition({
        foodName: food.name,
        quantity: food.servings || 1,
        servingSize: food.servingSize
      });

      const updated = [...editFoods];
      updated[idx] = {
        ...updated[idx],
        calories: res.calories,
        protein: res.protein,
        carbs: res.carbs,
        fat: res.fat
      };
      setEditFoods(updated);
    } catch (err: any) {
      console.error(err);
      setEditError(`Failed to auto-calculate nutrition: ${err.message || err}. You can override manually below if needed.`);
    } finally {
      setCalculatingIndices(prev => ({ ...prev, [idx]: false }));
    }
  };

  const handleEditAddFood = () => {
    setEditFoods([...editFoods, { name: "", calories: 100, protein: 10, carbs: 10, fat: 2, servings: 1, servingSize: "" }]);
  };

  const handleEditRemoveFood = (idx: number) => {
    setEditFoods(editFoods.filter((_, i) => i !== idx));
  };

  const handleEditUpdateFood = (idx: number, field: string, val: any) => {
    const updated = [...editFoods];
    updated[idx] = { ...updated[idx], [field]: val };
    setEditFoods(updated);
  };

  const handleStartEdit = (log: FoodLog) => {
    setEditingFoodLog(log);
    setEditMealType(log.mealType);
    setEditDate(log.date);
    setEditFoods(log.foods.map(f => ({ ...f, servingSize: f.servingSize || "" })));
    setEditError("");
    setOverrideManual(false);
    setIsEditOpen(true);
  };

  const handleUpdateFoodLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFoodLog) return;
    const logId = editingFoodLog.id || editingFoodLog._id;
    if (!logId) {
      setEditError("Missing log ID.");
      return;
    }

    if (!editMealType) {
      setEditError("Please select a meal type.");
      return;
    }

    const invalidFood = editFoods.some(f => !f.name?.trim());
    if (invalidFood) {
      setEditError("Please fill in the name of all food items.");
      return;
    }

    setUpdating(true);
    setEditError("");
    setSuccess("");
    setError("");

    try {
      await api.foodLogs.update(logId, {
        mealType: editMealType,
        date: editDate,
        foods: editFoods
      });

      setSuccess("Meal Logged Successfully");
      setIsEditOpen(false);
      setEditingFoodLog(null);
      onRefresh();
    } catch (err: any) {
      setEditError(err.message || "Failed to edit food log.");
    } finally {
      setUpdating(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearchLoading(true);
    setError("");
    try {
      const results = await api.usda.search(query);
      setSearchResults(results);
      const devs: Record<string, number> = {};
      results.forEach(r => {
        devs[r.id] = 1;
      });
      setSelectedServings(devs);
    } catch (err: any) {
      setError(err.message || "Failed to search foods.");
    } finally {
      setSearchLoading(false);
    }
  };

  const updateServings = (id: string, multiplier: number) => {
    setSelectedServings(prev => ({
      ...prev,
      [id]: Math.max(0.5, (prev[id] || 1) + multiplier)
    }));
  };

  const handleLogFood = async (food: USDAFoodResult) => {
    setLogLoading(true);
    setError("");
    setSuccess("");
    const servings = selectedServings[food.id] || 1;

    try {
      await api.foodLogs.create({
        mealType: selectedMeal,
        date,
        foods: [{
          name: food.name,
          calories: Math.round(food.calories * servings),
          protein: Math.round(food.protein * servings * 10) / 10,
          carbs: Math.round(food.carbs * servings * 10) / 10,
          fat: Math.round(food.fat * servings * 10) / 10,
          servings: servings
        }]
      });
      setSuccess("Meal Logged Successfully");
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to log food.");
    } finally {
      setLogLoading(false);
    }
  };

  const handleConfirmDeleteLog = async () => {
    if (!logToDelete) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await api.foodLogs.delete(logToDelete);
      setSuccess("Meal record deleted successfully.");
      onRefresh();
      setIsConfirmOpen(false);
      setLogToDelete(null);
    } catch (err: any) {
      setError(err.message || "Failed to remove item.");
      setIsConfirmOpen(false);
      setLogToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const activeLogs = foodLogs.filter(log => log.date === date);
  const rawTotals = activeLogs.reduce((acc, log) => {
    acc.calories += log.totalCalories || 0;
    acc.protein += log.totalProtein || 0;
    acc.carbs += log.totalCarbs || 0;
    acc.fat += log.totalFat || 0;
    return acc;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const totals = {
    calories: Math.round(rawTotals.calories),
    protein: Math.round(rawTotals.protein * 10) / 10,
    carbs: Math.round(rawTotals.carbs * 10) / 10,
    fat: Math.round(rawTotals.fat * 10) / 10
  };

  const calPct = Math.min(100, Math.round((totals.calories / (user.targetCalories || 2000)) * 100));
  const proPct = Math.min(100, Math.round((totals.protein / (user.targetProtein || 150)) * 105));
  const carbPct = Math.min(100, Math.round((totals.carbs / (user.targetCarbs || 250)) * 100));
  const fatPct = Math.min(100, Math.round((totals.fat / (user.targetFat || 70)) * 100));

  return (
    <div id="nutrition-section" className="space-y-6">
      {error && <div className="bg-red-950/40 border border-red-900 text-red-200 text-sm p-3 rounded-lg">{error}</div>}
      {success && <div className="bg-emerald-950/40 border border-emerald-900 text-emerald-200 text-sm p-3 rounded-lg">{success}</div>}

      {/* MACROS HUD STATS */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-sans font-medium tracking-tight text-white flex items-center gap-2">
              <Apple className="w-5 h-5 text-emerald-400" />
              Macronutrient Progress Tracker
            </h2>
            <p className="text-slate-400 text-xs">Visualize nutrition logs, daily targets, and dynamic deficits</p>
          </div>
          <div>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-slate-400">Calories Balance</span>
              <Flame className="w-4 h-4 text-orange-400" />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-mono font-bold text-white">{totals.calories}</span>
              <span className="text-xs text-slate-500">/ {user.targetCalories || 2200} kcal</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-orange-400 h-full rounded-full transition-all duration-300" style={{ width: `${calPct}%` }}></div>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">{calPct}% of target reached</span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-slate-400 font-sans">Protein (Muscle Build)</span>
              <span className="text-xs font-mono font-medium text-teal-400">Target: {user.targetProtein || 150}g</span>
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-mono font-bold text-teal-400">{totals.protein}g</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-teal-400 h-full rounded-full transition-all duration-300" style={{ width: `${proPct}%` }}></div>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">{proPct}% of daily need</span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-slate-400 font-sans">Carbohydrates</span>
              <span className="text-xs font-mono font-medium text-amber-400">Target: {user.targetCarbs || 250}g</span>
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-mono font-bold text-amber-400">{totals.carbs}g</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-amber-400 h-full rounded-full transition-all duration-300" style={{ width: `${carbPct}%` }}></div>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">{carbPct}% of daily allowance</span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-slate-400 font-sans">Healthy Fats</span>
              <span className="text-xs font-mono font-medium text-rose-400">Target: {user.targetFat || 70}g</span>
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-mono font-bold text-rose-400">{totals.fat}g</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-rose-400 h-full rounded-full transition-all duration-300" style={{ width: `${fatPct}%` }}></div>
            </div>
            <span className="text-[10px] text-slate-500 mt-1">{fatPct}% of daily allowance</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* FOOD SEARCH BLOCK */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-200">Search Food Nutrition Database</h3>
          {error && <div className="bg-red-950/40 border border-red-900 text-red-200 text-sm p-3 rounded-lg mb-2">{error}</div>}

          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500">
                <Search className="w-4 h-4" />
              </span>
              <input
                id="search-query-input"
                type="text"
                placeholder="e.g. eggs, chicken breast, salmon, oatmeal..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>
            <button
              type="submit"
              disabled={searchLoading}
              className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-medium rounded-lg text-xs py-1.5 px-4 focus:outline-none transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" /> {searchLoading ? "Busy..." : "Search"}
            </button>
          </form>

          {/* MEAL SLOT SELECTOR FOR ADDING SEARCH RESULTS */}
          <div className="flex gap-2 items-center border-b border-slate-800 pb-3">
            <span className="text-xs text-slate-500 font-medium">Log Selected items To:</span>
            {["Breakfast", "Lunch", "Dinner", "Snack"].map(meal => (
              <button
                key={meal}
                type="button"
                onClick={() => setSelectedMeal(meal)}
                className={`px-2.5 py-1 rounded text-xs font-medium focus:outline-none transition ${
                  selectedMeal === meal
                    ? "bg-teal-500/10 text-teal-400 border border-teal-500/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {meal}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">Search foods to view detailed macronutrient listings and add to diary</p>
            ) : (
              searchResults.map(food => {
                const servings = selectedServings[food.id] || 1;
                return (
                  <div key={food.id} className="bg-slate-950/40 p-3 rounded-lg border border-slate-800/60 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-slate-200">{food.name}</span>
                      <div className="flex flex-wrap gap-x-3 text-[11px] text-slate-400 font-mono">
                        <span className="text-slate-300">🔥 {Math.round(food.calories * servings)} kcal</span>
                        <span className="text-teal-400">P: {Math.round(food.protein * servings * 10) / 10}g</span>
                        <span className="text-amber-400">C: {Math.round(food.carbs * servings * 10) / 10}g</span>
                        <span className="text-rose-400">F: {Math.round(food.fat * servings * 10) / 10}g</span>
                      </div>
                    </div>
                    {/* Quantity controls and add button */}
                    <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-slate-800/40 pt-2 sm:pt-0">
                      <div className="flex items-center gap-2 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                        <button
                          type="button"
                          onClick={() => updateServings(food.id, -0.5)}
                          className="text-xs text-slate-400 hover:text-white px-1 font-bold"
                        >-</button>
                        <span className="text-xs font-mono text-white text-center w-8">{servings}x</span>
                        <button
                          type="button"
                          onClick={() => updateServings(food.id, 0.5)}
                          className="text-xs text-slate-400 hover:text-white px-1 font-bold"
                        >+</button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLogFood(food)}
                        disabled={logLoading}
                        className="bg-slate-800 hover:bg-slate-700 hover:text-white text-slate-300 px-3 py-1 text-xs rounded border border-slate-700/60 flex items-center gap-1 focus:outline-none"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* LOGGED DIARY HISTORY */}
        <div className="lg:col-span-2 sm:col-span-1 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-white">Daily Meal Diary</h3>
          {activeLogs.length === 0 ? (
            <div className="text-center py-10 space-y-4 border border-dashed border-slate-800 rounded-xl bg-slate-950/20">
              <Apple className="w-8 h-8 text-emerald-500/50 mx-auto" />
              <p className="text-xs text-slate-400 font-sans">No nutrition data logged yet.</p>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("search-query-input") || document.querySelector("input[placeholder*='Search']");
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth" });
                    setTimeout(() => (el as HTMLInputElement).focus(), 300);
                  }
                }}
                className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 hover:border-slate-650 px-3.5 py-1.5 rounded-lg text-xs font-semibold select-none transition cursor-pointer"
              >
                Log First Meal
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeLogs.map(log => (
                <div key={log.id || log._id} className="bg-slate-950/60 p-3 rounded-lg border border-slate-900 hover:border-slate-800 flex justify-between items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-1.5 mb-1">
                      <span className="text-[10px] uppercase font-bold text-teal-400 font-mono tracking-wider">{log.mealType}</span>
                      <span className="text-xs font-medium text-slate-300 truncate block">
                        {log.foods.map(f => `${f.name} (${f.servings}x)`).join(", ")}
                      </span>
                    </div>
                    <div className="flex gap-x-2 text-[10px] text-slate-500 font-mono">
                      <span>🔥 {log.totalCalories} Kcal</span>
                      <span>P: {log.totalProtein}g</span>
                      <span>C: {log.totalCarbs}g</span>
                      <span>F: {log.totalFat}g</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(log)}
                      className="text-teal-400 hover:text-teal-300 hover:bg-slate-900 p-1 rounded-lg focus:outline-none"
                      title="Edit meal log"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLogToDelete(log.id || log._id || "");
                        setIsConfirmOpen(true);
                      }}
                      className="text-red-400 hover:text-red-300 hover:bg-slate-900 p-1 rounded-lg focus:outline-none"
                      title="Delete meal log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={isConfirmOpen}
        title="Delete Meal Log"
        message="Are you sure you want to delete this meal log?"
        isLoading={deleting}
        onConfirm={handleConfirmDeleteLog}
        onCancel={() => {
          setIsConfirmOpen(false);
          setLogToDelete(null);
        }}
        confirmColor="red"
      />

      {/* CUSTOM EDIT FOOD LOG MODAL */}
      {isEditOpen && (
        <div id="edit-food-log-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div 
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm transition-opacity duration-350" 
            onClick={updating ? undefined : () => setIsEditOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-10 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2 select-none">
                <Apple className="w-5 h-5 text-emerald-400" />
                Edit Food Log Entry
              </h3>
              <button 
                type="button" 
                onClick={() => setIsEditOpen(false)}
                disabled={updating}
                className="text-slate-400 hover:text-white p-1 text-sm focus:outline-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateFoodLogSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {editError && (
                <div className="bg-red-950/40 border border-red-900 text-red-200 text-xs p-3 rounded-lg">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Meal Category</label>
                  <select
                    value={editMealType}
                    onChange={e => setEditMealType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 focus:outline-none focus:border-teal-500"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Dinner">Dinner</option>
                    <option value="Snack">Snack</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Logging Date</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={e => setEditDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Foods Logged</h4>
                  <button
                    type="button"
                    onClick={handleEditAddFood}
                    className="text-teal-400 hover:text-teal-300 border border-teal-800 hover:border-teal-700/60 rounded-md py-1 px-2.5 text-[11px] flex items-center gap-1 focus:outline-none"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>

                <div className="space-y-4 max-h-[44vh] overflow-y-auto pr-1">
                  {editFoods.map((food, idx) => (
                    <div key={idx} className="space-y-3 bg-slate-950/70 p-4 rounded-xl border border-slate-800/85">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold uppercase tracking-wider">Food Name</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Scrambled Eggs"
                            value={food.name || ""}
                            onChange={e => handleEditUpdateFood(idx, "name", e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold uppercase tracking-wider text-center">Qty / Servings</label>
                          <input
                            type="number"
                            min="0.1"
                            step="0.1"
                            required
                            value={food.servings || 1}
                            onChange={e => handleEditUpdateFood(idx, "servings", parseFloat(e.target.value) || 1)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-2 text-xs text-slate-100 font-mono text-center focus:outline-none focus:border-teal-500 transition-colors"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold uppercase tracking-wider">Serving Size <span className="text-[9px] text-slate-500 lowercase">(opt)</span></label>
                          <input
                            type="text"
                            placeholder="e.g. 100g, 1 cup"
                            value={food.servingSize || ""}
                            onChange={e => handleEditUpdateFood(idx, "servingSize", e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-teal-500 transition-colors"
                          />
                        </div>

                        <div className="sm:col-span-3 flex items-center gap-2 h-9">
                          <button
                            type="button"
                            onClick={() => handleAutoCalculate(idx)}
                            disabled={calculatingIndices[idx]}
                            className="flex-1 bg-teal-500/15 hover:bg-teal-500/20 border border-teal-500/35 hover:border-teal-400/40 text-teal-400 py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all focus:outline-none disabled:opacity-55"
                            title="Auto Calculate Nutrition using Gemini AI"
                          >
                            {calculatingIndices[idx] ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                            )}
                            <span className="text-[11px]">Auto Calc</span>
                          </button>

                          {editFoods.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleEditRemoveFood(idx)}
                              className="text-red-400 hover:text-red-300 border border-slate-800 hover:border-red-900/60 p-1.5 rounded-lg focus:outline-none transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="grid grid-cols-4 gap-2.5">
                          {/* Calories Card */}
                          <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg flex flex-col justify-between min-h-[56px] relative overflow-hidden transition-all">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold tracking-wider flex-shrink-0 select-none">
                              <span>CALORIES</span>
                              <Flame className="w-3.5 h-3.5 text-amber-500" />
                            </div>
                            {overrideManual ? (
                              <input
                                type="number"
                                min="0"
                                value={food.calories || 0}
                                onChange={e => handleEditUpdateFood(idx, "calories", parseFloat(e.target.value) || 0)}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 mt-1 text-xs text-teal-400 font-mono text-center focus:outline-none focus:border-teal-500 transition-colors"
                              />
                            ) : (
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1 text-center truncate">
                                {food.calories || 0} <span className="text-[9px] text-slate-500 font-normal font-sans">kcal</span>
                              </div>
                            )}
                          </div>

                          {/* Protein Card */}
                          <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg flex flex-col justify-between min-h-[56px] relative overflow-hidden transition-all">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold tracking-wider flex-shrink-0 select-none">
                              <span>PROTEIN</span>
                              <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            </div>
                            {overrideManual ? (
                              <input
                                type="number"
                                min="0"
                                value={food.protein || 0}
                                onChange={e => handleEditUpdateFood(idx, "protein", parseFloat(e.target.value) || 0)}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 mt-1 text-xs text-teal-400 font-mono text-center focus:outline-none focus:border-teal-500 transition-colors"
                              />
                            ) : (
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1 text-center truncate">
                                {food.protein || 0} <span className="text-[9px] text-slate-500 font-normal font-sans">g</span>
                              </div>
                            )}
                          </div>

                          {/* Carbs Card */}
                          <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg flex flex-col justify-between min-h-[56px] relative overflow-hidden transition-all">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold tracking-wider flex-shrink-0 select-none">
                              <span>CARBS</span>
                              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                            </div>
                            {overrideManual ? (
                              <input
                                type="number"
                                min="0"
                                value={food.carbs || 0}
                                onChange={e => handleEditUpdateFood(idx, "carbs", parseFloat(e.target.value) || 0)}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 mt-1 text-xs text-teal-400 font-mono text-center focus:outline-none focus:border-teal-500 transition-colors"
                              />
                            ) : (
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1 text-center truncate">
                                {food.carbs || 0} <span className="text-[9px] text-slate-500 font-normal font-sans">g</span>
                              </div>
                            )}
                          </div>

                          {/* Fat Card */}
                          <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg flex flex-col justify-between min-h-[56px] relative overflow-hidden transition-all">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold tracking-wider flex-shrink-0 select-none">
                              <span>FAT</span>
                              <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            </div>
                            {overrideManual ? (
                              <input
                                type="number"
                                min="0"
                                value={food.fat || 0}
                                onChange={e => handleEditUpdateFood(idx, "fat", parseFloat(e.target.value) || 0)}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 mt-1 text-xs text-teal-400 font-mono text-center focus:outline-none transition-colors"
                              />
                            ) : (
                              <div className="text-sm font-bold text-slate-100 font-mono mt-1 text-center truncate">
                                {food.fat || 0} <span className="text-[9px] text-slate-500 font-normal font-sans">g</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {calculatingIndices[idx] && (
                          <div className="flex items-center gap-1.5 mt-2.5 text-[11px] text-teal-400 font-sans font-medium px-1 flex-shrink-0 select-none">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                            <span>Calculating nutrition...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* OVERRIDE TOOGLE CONTROL */}
                <div className="flex items-center gap-2 px-1 pt-1 border-t border-slate-800/50">
                  <input
                    type="checkbox"
                    id="manual-override-checkbox"
                    checked={overrideManual}
                    onChange={e => setOverrideManual(e.target.checked)}
                    className="rounded border-slate-800 bg-slate-950 text-teal-500 focus:ring-teal-500 w-4 h-4 cursor-pointer focus:ring-offset-0 focus:outline-none transition-all"
                  />
                  <label htmlFor="manual-override-checkbox" className="text-xs text-slate-300 font-medium cursor-pointer flex items-center gap-1.5 select-none hover:text-white transition-colors">
                    <span>Override nutrition values manually</span>
                    <span className="text-[10px] text-slate-500 font-normal font-sans">(unlocks manual edits for calories & macros)</span>
                  </label>
                </div>
              </div>
            </form>

            <div className="bg-slate-950/60 border-t border-slate-800/80 px-6 py-4 flex items-center justify-end gap-3 flex-shrink-0">
              <button
                type="button"
                disabled={updating}
                onClick={() => setIsEditOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors focus:outline-none disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={handleUpdateFoodLogSubmit}
                className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition duration-200 focus:outline-none disabled:opacity-55"
              >
                {updating ? (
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
    </div>
  );
};

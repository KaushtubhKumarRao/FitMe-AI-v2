import React from "react";
import { 
  Dumbbell, 
  Trash2, 
  Plus, 
  Sparkles, 
  Clock, 
  Calendar, 
  BookOpen, 
  Info,
  Scale,
  Edit2,
  X
} from "lucide-react";
import { api } from "../services/api";

interface WorkoutsTabProps {
  workouts: any[];
  user: any;
  onRefresh: () => void;
}

export default function WorkoutsTab({ workouts, user, onRefresh }: WorkoutsTabProps) {
  // Local states
  const [loading, setLoading] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");

  // Form states
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [editingWorkout, setEditingWorkout] = React.useState<any>(null);

  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("Weight Training");
  const [duration, setDuration] = React.useState("45");
  const [intensity, setIntensity] = React.useState("Medium");
  const [caloriesBurned, setCaloriesBurned] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = React.useState("");

  const categories = [
    "Running", "Walking", "Cycling", "Swimming", "Weight Training", 
    "Yoga", "HIIT", "Cardio", "CrossFit", "Home Workout", "Custom Workout"
  ];

  // MET Trigger Calculator
  const handleCalculateMET = async () => {
    try {
      setLoading(true);
      const res = await api.calculateBurnedCycles({
        category,
        duration,
        intensity
      });
      if (res && res.caloriesBurned) {
        setCaloriesBurned(String(res.caloriesBurned));
        setSuccessMsg(`MET calculator estimated ${res.caloriesBurned} kcal burned!`);
        setTimeout(() => setSuccessMsg(""), 4000);
      }
    } catch (err: any) {
      setErrorMsg("Failed to run MET calculations: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Create Workout Log submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Workout name is required.");
      return;
    }
    setErrorMsg("");
    setLoading(true);

    try {
      if (editingWorkout) {
        // Edit log
        await api.updateWorkout(editingWorkout.id, {
          name, category, duration: Number(duration), intensity, caloriesBurned: Number(caloriesBurned), date, notes
        });
        setSuccessMsg("Workout log updated successfully!");
        setEditingWorkout(null);
      } else {
        // Add log
        await api.addWorkout({
          name, category, duration: Number(duration), intensity, caloriesBurned: Number(caloriesBurned), date, notes
        });
        setSuccessMsg("New workout logged and safe, XP points awarded!");
      }

      // Reset
      setName("");
      setCaloriesBurned("");
      setNotes("");
      setShowAddForm(false);
      onRefresh();
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to log workout");
    } finally {
      setLoading(false);
    }
  };

  // Load editing workout data
  const handleStartEdit = (w: any) => {
    setEditingWorkout(w);
    setName(w.name);
    setCategory(w.category);
    setDuration(String(w.duration));
    setIntensity(w.intensity);
    setCaloriesBurned(String(w.caloriesBurned));
    setDate(w.date);
    setNotes(w.notes || "");
    setShowAddForm(true);
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  // Delete log
  const handleDelete = async (id: string) => {
    try {
      await api.deleteWorkout(id);
      setSuccessMsg("Workout deleted successfully.");
      onRefresh();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete log");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title overview and togglers */}
      <div className="flex justify-between items-center bg-[#111111] p-6 rounded-3xl border border-white/5 shadow-md">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center space-x-2.5 font-display tracking-tight">
            <Dumbbell className="h-5 w-5 text-teal-400" />
            <span>Workout Management & Logger</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Log workout details, compute estimated power via MET scales, and trace historic stats.</p>
        </div>

        <button
          onClick={() => {
            setEditingWorkout(null);
            setShowAddForm(!showAddForm);
          }}
          className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4.5 py-2.5 rounded-2xl text-xs flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
        >
          {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showAddForm ? "Close Form" : "Log New Workout"}</span>
        </button>
      </div>

      {/* Messages */}
      {successMsg && (
        <div className="bg-teal-950/40 border border-teal-500/20 p-3.5 rounded-2xl text-teal-405 text-xs">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-950/40 border border-[#f43f5e]/20 p-3.5 rounded-2xl text-rose-400 text-xs">
          {errorMsg}
        </div>
      )}

      {/* ADD/EDIT FORM */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-[#111111] border border-white/5 p-6 rounded-3xl space-y-5 shadow-xl">
          <h3 className="text-xs font-bold text-teal-400 uppercase tracking-widest font-mono">
            {editingWorkout ? "Edit Workout Log entry" : "Create New Workout Log entry"}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Workout title */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Workout Name / Exercise</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Bench Press Squat, Afternoon Walk"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            {/* Category dropdown */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Category Group</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Intensity */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Intensity Level</label>
              <select
                value={intensity}
                onChange={(e) => setIntensity(e.target.value)}
                className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              >
                <option value="Low">Low Effort (Leisurely)</option>
                <option value="Medium">Medium Effort (Moderate)</option>
                <option value="High">High Effort (Vigorous)</option>
              </select>
            </div>

            {/* Duration */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Duration (Minutes)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="45"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            {/* Calories Burned with MET button helper */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold text-slate-400">Calories Burned (kcal)</label>
                <button
                  type="button"
                  onClick={handleCalculateMET}
                  className="text-[10px] text-teal-400 hover:text-teal-300 font-bold flex items-center space-x-1 transition-all"
                  title="Estimate using MET coefficients and your profile weight"
                >
                  <Sparkles className="h-3 w-3 mr-0.5" />
                  <span>Estimate MET</span>
                </button>
              </div>
              <input
                type="number"
                value={caloriesBurned}
                onChange={(e) => setCaloriesBurned(e.target.value)}
                placeholder="Leave blank for automatic calorie calculations"
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
              />
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400">Date Logged</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-mono"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-400">Coaching Notes / Extra Records</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Completed target reps, slight sore in joints"
              className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
            />
          </div>

          <div className="flex justify-end space-x-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setEditingWorkout(null);
                setName("");
              }}
              className="px-4 py-2 border border-white/5 hover:bg-[#161616] text-slate-300 text-xs font-bold rounded-2xl transition-all cursor-pointer font-sans"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-teal-500 hover:bg-teal-400 disabled:bg-teal-700 text-slate-950 text-xs px-5 py-2 rounded-2xl font-bold transition-all cursor-pointer font-sans"
            >
              {loading ? "Processing..." : editingWorkout ? "Update Log" : "Save Workout"}
            </button>
          </div>
        </form>
      )}

      {/* WORKOUT HEALTH GRID HISTORY */}
      <div className="space-y-4">
        <h3 className="text-xs uppercase tracking-widest text-slate-500 font-mono font-bold">Your Historical Workout Diary Logs</h3>

        {workouts.length === 0 ? (
          <div className="p-10 bg-[#111111] border border-white/5 rounded-3xl text-center text-slate-400">
            <BookOpen className="h-8 w-8 text-teal-500/20 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-300">No logged workout activities.</p>
            <p className="text-xs text-slate-550 mt-1.5 max-w-sm mx-auto leading-relaxed">Press the "Log New Workout" button to create entries manually or use the MET estimate tools.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workouts.map((w) => (
              <div 
                key={w.id} 
                className="bg-[#111111] border border-white/5 p-5 rounded-3xl flex items-start justify-between hover:border-teal-500/20 hover:bg-[#161616]/50 transition-all group shadow-sm"
              >
                <div className="space-y-2.5 w-4/5">
                  <div className="flex items-center space-x-2">
                    <span className="text-[9px] bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full font-mono uppercase font-bold">
                      {w.category}
                    </span>
                    <span className="text-xs text-slate-500 font-mono flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>{w.date}</span>
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-white tracking-tight">{w.name}</h4>

                  {w.notes && (
                    <p className="text-xs text-slate-400 font-sans italic">“{w.notes}”</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-3 border-t border-white/5 mt-3">
                    <span className="flex items-center space-x-1">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      <strong className="text-slate-300">{w.duration} mins</strong>
                    </span>

                    <span className="flex items-center space-x-1">
                      <Scale className="h-3.5 w-3.5 text-slate-500" />
                      <span className="text-[11px]">Effort:</span>
                      <strong className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                        w.intensity === "High" ? "bg-rose-500/10 text-rose-450" :
                        w.intensity === "Medium" ? "bg-amber-500/10 text-amber-400" : "bg-teal-500/15 text-teal-400"
                      }`}>{w.intensity}</strong>
                    </span>

                    <span className="text-white/5">|</span>

                    <span className="flex items-center space-x-1">
                      <Sparkles className="h-3.5 w-3.5 text-teal-450" />
                      <strong className="text-teal-400">{w.caloriesBurned || 0} kcal</strong>
                    </span>
                  </div>
                </div>

                <div className="flex space-x-1.5">
                  <button
                    onClick={() => handleStartEdit(w)}
                    className="p-1.5 text-slate-500 hover:text-teal-400 hover:bg-black/50 rounded-xl transition-all cursor-pointer"
                    title="Edit logged info"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(w.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-450 hover:bg-black/50 rounded-xl transition-all cursor-pointer"
                    title="Delete log"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}


// ---------------------------------new oced 
import React from "react";
import { 
  Sparkles, 
  Plus, 
  Trash2, 
  Calendar, 
  Check, 
  Dumbbell, 
  Heart, 
  Zap,
  RefreshCw,
  Info
} from "lucide-react";
import { api } from "../services/api";

interface AIWorkoutPlannerProps {
  user: any;
  workoutPlans: any[];
  onRefresh: () => void;
}

export default function AIWorkoutPlanner({ user, workoutPlans: initialWorkoutPlans, onRefresh }: AIWorkoutPlannerProps) {
  const [loading, setLoading] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");

  // Local state to manage instantaneous UI deletion updates seamlessly
  const [localPlans, setLocalPlans] = React.useState<any[]>([]);

  // Sync incoming props to local state safely
  React.useEffect(() => {
    if (initialWorkoutPlans) {
      setLocalPlans(initialWorkoutPlans);
    }
  }, [initialWorkoutPlans]);

  // Plan generation parameters
  const [fitnessGoal, setFitnessGoal] = React.useState(user?.fitnessGoal || "Muscle Gain");
  const [experienceLevel, setExperienceLevel] = React.useState(user?.experienceLevel || "Beginner");
  const [workoutDays, setWorkoutDays] = React.useState("3");
  const [workoutDuration, setWorkoutDuration] = React.useState("60");
  const [equipmentList, setEquipmentList] = React.useState<string[]>([]);
  const [extraPrompts, setExtraPrompts] = React.useState("");

  const possibleEquipment = [
    "Dumbbells", "Barbell", "Resistance Bands", "Kettlebells", "Pull-up Bar", 
    "Cable Machine", "Treadmill/Bike", "Bodyweight Only"
  ];

  const handleToggleEquipment = (eq: string) => {
    if (equipmentList.includes(eq)) {
      setEquipmentList(equipmentList.filter(e => e !== eq));
    } else {
      setEquipmentList([...equipmentList, eq]);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await api.generateWorkoutPlan({
        fitnessGoal,
        experienceLevel,
        workoutDays: Number(workoutDays),
        workoutDuration: Number(workoutDuration),
        equipment: equipmentList,
        specialNeeds: extraPrompts
      });

      if (res && res.plan) {
        setSuccessMsg(res.isMock 
          ? "No real API key registered: Loaded structured plan template. Insert your secrets to test Gemini AI live!" 
          : "Sleek AI Workout Plan generated and stored successfully!"
        );
        onRefresh();
      }
    } catch (err: any) {
      setErrorMsg("Failed to call AI trainer: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fixed Structural Polymorphic Deletion Handler
  const handleDeletePlan = async (id: string) => {
    if (!id) {
      setErrorMsg("Error: Invalid Plan ID identifier detected.");
      return;
    }
    
    try {
      setErrorMsg("");
      await api.deleteWorkoutPlan(id);
      
      // Instantly optimize UI view by slicing item reactively
      setLocalPlans((prev) => prev.filter((p) => p._id !== id && p.id !== id));
      setSuccessMsg("Workout plan removed from logs successfully.");
      
      // Trigger background synchronization trigger wrapper
      onRefresh();
    } catch (err: any) {
      setErrorMsg("Error: " + err.message);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Title box */}
      <div className="bg-[#111111] p-6 rounded-3xl border border-white/5 space-y-1.5 shadow-sm">
        <h2 className="text-xl font-bold text-white flex items-center space-x-2.5 font-display tracking-tight">
          <Sparkles className="h-5 w-5 text-teal-400 animate-pulse" />
          <span>AI Workout Generator & Calendar Planner</span>
        </h2>
        <p className="text-xs text-slate-500">
          Generate complete custom workout schedules, equipment combinations, and rest time specifications. Powered directly by Gemini AI.
        </p>
      </div>

      {successMsg && (
        <div className="bg-teal-900/40 border border-teal-500/20 p-3.5 rounded-2xl text-teal-400 text-xs shadow-md font-sans">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-950/40 border border-rose-500/20 p-3.5 rounded-2xl text-rose-400 text-xs shadow-md font-sans">
          {errorMsg}
        </div>
      )}

      {/* PARAMETERS CONFIG FOR AI */}
      <form onSubmit={handleGenerate} className="bg-[#111111] border border-white/5 p-6 rounded-3xl shadow-xl space-y-5">
        <h3 className="text-xs font-bold text-slate-550 uppercase tracking-widest font-mono">Configure AI Trainer Objectives</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Goal selection */}
          <div className="space-y-1.5">
            <label className="block text-xs text-slate-400 font-semibold">Fitness Objective</label>
            <select
              value={fitnessGoal}
              onChange={(e) => setFitnessGoal(e.target.value)}
              className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
            >
              <option value="Weight Loss">Weight Loss</option>
              <option value="Muscle Gain">Muscle Gain</option>
              <option value="Strength Building">Strength Building</option>
              <option value="Fat Loss">Fat Loss</option>
              <option value="Endurance">Endurance Building</option>
            </select>
          </div>

          {/* Level */}
          <div className="space-y-1.5">
            <label className="block text-xs text-slate-400 font-semibold">Training Experience</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
            >
              <option value="Beginner">Beginner Level</option>
              <option value="Intermediate">Intermediate Level</option>
              <option value="Advanced">Advanced Level</option>
            </select>
          </div>

          {/* Active days scale */}
          <div className="space-y-1.5">
            <label className="block text-xs text-slate-400 font-semibold">Workout Days Per Week</label>
            <select
              value={workoutDays}
              onChange={(e) => setWorkoutDays(e.target.value)}
              className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
            >
              <option value="2">2 Days (Express)</option>
              <option value="3">3 Days (Full Body Split)</option>
              <option value="4">4 Days (Upper Lower Split)</option>
              <option value="5">5 Days (Bro PPL Split)</option>
            </select>
          </div>

          {/* Duration selection */}
          <div className="space-y-1.5">
            <label className="block text-xs text-slate-400 font-semibold">Session Duration</label>
            <select
              value={workoutDuration}
              onChange={(e) => setWorkoutDuration(e.target.value)}
              className="w-full bg-[#161616] border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
            >
              <option value="30">30 mins</option>
              <option value="45">45 mins</option>
              <option value="60">60 mins</option>
              <option value="75">75 mins</option>
              <option value="90">90 mins</option>
            </select>
          </div>
        </div>

        {/* Equipment Selector */}
        <div className="space-y-2">
          <label className="block text-xs text-slate-400 font-semibold">Available Gear & Equipments</label>
          <div className="flex flex-wrap gap-2">
            {possibleEquipment.map((eq) => {
              const selected = equipmentList.includes(eq);
              return (
                <button
                  type="button"
                  key={eq}
                  onClick={() => handleToggleEquipment(eq)}
                  className={`px-3.5 py-2 rounded-2xl text-[11px] font-bold border transition-all cursor-pointer ${
                    selected 
                      ? "bg-teal-500/15 text-teal-400 border-teal-500/30 font-sans" 
                      : "bg-black/40 text-slate-400 border-white/5 hover:bg-black/80 font-sans"
                  }`}
                >
                  {eq}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <label className="block text-xs text-slate-400 font-semibold">Special Requests / Restrictions / Injuries</label>
          <input
            type="text"
            value={extraPrompts}
            onChange={(e) => setExtraPrompts(e.target.value)}
            placeholder="e.g. Focus on chest development, skip kneeling movements, lower back sore"
            className="w-full bg-black/40 border border-white/5 rounded-2xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-teal-500 hover:bg-teal-400 disabled:bg-[#161616] disabled:text-slate-550 text-slate-950 font-extrabold text-xs py-3 rounded-2xl transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer font-sans"
        >
         {( loading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-slate-950" />
              <span>Gemini is Synthesizing Custom Plan...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-slate-950" />
              <span>Generate AI Plan</span>
            </>
          )
        )}
        </button>
      </form>

      {/* DISPLAY PREVIOUS PLANS */}
      <div className="space-y-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center space-x-1.5">
          <Calendar className="h-4 w-4 text-teal-400" />
          <span>Active Workout Plans Logs</span>
        </h3>

        {localPlans.length === 0 ? (
          <div className="bg-[#111111] p-10 rounded-3xl border border-white/5 text-center text-slate-405">
            <Sparkles className="h-8 w-8 text-teal-500/20 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-300">No workout programs registered.</p>
            <p className="text-xs text-slate-550 mt-1.5 max-w-sm mx-auto leading-relaxed">Configure parameters above and click "Generate AI Plan" to launch custom calendars.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {localPlans.map((plan, ix) => (
              <div key={plan._id || plan.id} className="bg-[#111111] border border-white/5 rounded-3xl p-6 shadow-xl space-y-5">
                
                {/* Plan Header metadata */}
                <div className="flex justify-between items-start border-b border-white/5 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-[9px] font-bold text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded-full border border-teal-500/15 font-mono uppercase">
                        PLAN #{localPlans.length - ix}
                      </span>
                      <span className="text-xs text-slate-555 font-mono">Created: {new Date(plan.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-base font-bold text-white font-display tracking-tight mt-1.5">
                      {plan.workoutDays} Day Special Program • For {plan.experienceLevel} {plan.fitnessGoal || plan.goal}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDeletePlan(plan._id || plan.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-450 bg-[#161616] border border-white/5 rounded-xl transition-all cursor-pointer"
                    title="Remove plan"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Calendar Schedule Grid Render */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {plan.schedule && plan.schedule.map((entry: any, sIdx: number) => (
                    <div key={sIdx} className="bg-black/30 p-4 border border-white/5 rounded-2xl space-y-2.5 flex flex-col justify-between hover:border-teal-550/15 transition-all">
                      <div className="space-y-1 font-sans">
                        <div className="flex justify-between items-center text-[9px] text-teal-400 font-mono uppercase font-bold tracking-widest">
                          <span>{entry.day || "Active Day"}</span>
                          <span>{entry.rest ? `Rest: ${entry.rest}` : ""}</span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-100 leading-tight block mt-1">{entry.exercise}</h4>
                        {entry.notes && (
                          <p className="text-xs text-slate-400 italic">“{entry.notes}”</p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-white/5 flex justify-between items-center text-xs">
                        <div className="flex space-x-2 text-slate-400 font-mono text-[10px]">
                          <span>SETS: <strong className="text-white">{entry.sets || 3}</strong></span>
                          <span>•</span>
                          <span>REPS: <strong className="text-white">{entry.reps || "10-12"}</strong></span>
                        </div>
                        <span className="text-[9px] text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-full font-mono font-bold uppercase">
                          {entry.estimatedCalories || 200} kcal
                        </span>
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
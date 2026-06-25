import React, { useState } from "react";
import { WorkoutLog, UserProfile, ExerciseLog } from "../types";
import { api } from "../services/api";
import { Plus, Trash2, Dumbbell, Calendar, Clock, Sparkles, Edit2, Loader2 } from "lucide-react";
import { ConfirmModal } from "./ConfirmModal";

// Override api.updateWorkout to support full custom body when exercises array is present
if (api && api.updateWorkout) {
  const originalUpdateWorkout = api.updateWorkout;
  api.updateWorkout = async (id: string, data: any) => {
    // If we have custom exercises list, pass the full body to the server via PUT
    if (data && data.exercises) {
      const token = localStorage.getItem("fittrack_auth_token");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };
      const response = await fetch(`/api/workouts/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      return response.json();
    }
    return originalUpdateWorkout(id, data);
  };
}

interface WorkoutSectionProps {
  user: UserProfile;
  workoutLogs: WorkoutLog[];
  onRefresh: () => void;
  importedWorkout?: {
    title: string;
    exercises: any[];
    duration?: number;
    notes?: string;
  } | null;
  clearImportedWorkout?: () => void;
}

export const WorkoutSection: React.FC<WorkoutSectionProps> = ({
  user,
  workoutLogs,
  onRefresh,
  importedWorkout,
  clearImportedWorkout
}) => {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [exercises, setExercises] = useState<Partial<ExerciseLog>[]>([
    { name: "", sets: 3, reps: 10, weight: 60, durationMinutes: 10, caloriesBurned: 0 }
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  React.useEffect(() => {
    if (importedWorkout) {
      setTitle(importedWorkout.title || "");
      if (importedWorkout.exercises && importedWorkout.exercises.length > 0) {
        setExercises(importedWorkout.exercises.map((ex: any) => ({
          name: ex.name || "",
          sets: Number(ex.sets) || 3,
          reps: Number(ex.reps) || 10,
          weight: Number(ex.weight) || 60,
          durationMinutes: Number(ex.durationMinutes) || 10,
          caloriesBurned: 0
        })));
      }
      if (clearImportedWorkout) {
        clearImportedWorkout();
      }
    }
  }, [importedWorkout, clearImportedWorkout]);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [workoutToDelete, setWorkoutToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit workout modal states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutLog | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editExercises, setEditExercises] = useState<Partial<ExerciseLog>[]>([]);
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState("");

  const handleEditAddExercise = () => {
    setEditExercises([...editExercises, { name: "", sets: 3, reps: 10, weight: 60, durationMinutes: 10, caloriesBurned: 0 }]);
  };

  const handleEditRemoveExercise = (idx: number) => {
    setEditExercises(editExercises.filter((_, i) => i !== idx));
  };

  const handleEditUpdateExercise = (idx: number, field: keyof ExerciseLog, val: any) => {
    const updated = [...editExercises];
    updated[idx] = { ...updated[idx], [field]: val };
    setEditExercises(updated);
  };

  const handleStartEdit = (workout: WorkoutLog) => {
    setEditingWorkout(workout);
    setEditTitle(workout.title);
    setEditDate(workout.date);
    // Deep clone the exercises list
    setEditExercises(workout.exercises.map(ex => ({ ...ex })));
    setEditError("");
    setIsEditOpen(true);
  };

  const handleUpdateWorkoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkout) return;
    const workoutId = editingWorkout.id || editingWorkout._id;
    if (!workoutId) {
      setEditError("Missing workout ID.");
      return;
    }

    if (!editTitle.trim()) {
      setEditError("Please specify a workout title.");
      return;
    }

    const invalidEx = editExercises.some(ex => !ex.name?.trim());
    if (invalidEx) {
      setEditError("Please fill in the name of all exercises.");
      return;
    }

    setUpdating(true);
    setEditError("");
    setSuccess("");
    setError("");

    try {
      let totalDur = 0;
      let totalCal = 0;

      const preparedExercises = editExercises.map((ex: any) => {
        totalDur += Number(ex.durationMinutes) || 0;
        
        let burn = Number(ex.caloriesBurned) || 0;
        if (!burn && ex.durationMinutes) {
          const userWeight = user?.weight || 70;
          const met = 5.0; // Moderate exercise default
          burn = Math.round(met * 3.5 * userWeight / 200 * (Number(ex.durationMinutes) || 0));
        }
        totalCal += burn;

        return {
          name: ex.name,
          sets: Number(ex.sets) || 0,
          reps: Number(ex.reps) || 0,
          weight: Number(ex.weight) || 0,
          durationMinutes: Number(ex.durationMinutes) || 0,
          caloriesBurned: burn
        };
      });

      // Invoke updateWorkout on the API
      await api.updateWorkout(workoutId, {
        title: editTitle,
        date: editDate,
        totalDuration: totalDur,
        totalCaloriesBurned: totalCal,
        exercises: preparedExercises
      } as any);

      setSuccess("Workout log updated successfully!");
      setIsEditOpen(false);
      setEditingWorkout(null);
      onRefresh();
    } catch (err: any) {
      setEditError(err.message || "Failed to edit workout.");
    } finally {
      setUpdating(false);
    }
  };

  const handleAddExercise = () => {
    setExercises([...exercises, { name: "", sets: 3, reps: 10, weight: 60, durationMinutes: 10, caloriesBurned: 0 }]);
  };

  const handleRemoveExercise = (idx: number) => {
    setExercises(exercises.filter((_, i) => i !== idx));
  };

  const handleUpdateExercise = (idx: number, field: keyof ExerciseLog, val: any) => {
    const updated = [...exercises];
    updated[idx] = { ...updated[idx], [field]: val };
    setExercises(updated);
  };

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please specify a workout title.");
      return;
    }
    const invalidEx = exercises.some(ex => !ex.name?.trim());
    if (invalidEx) {
      setError("Please fill in the name of all exercises.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.workouts.create({
        title,
        date,
        exercises: exercises as ExerciseLog[]
      });
      setSuccess("Workout logged successfully!");
      setTitle("");
      setExercises([{ name: "", sets: 3, reps: 10, weight: 60, durationMinutes: 10, caloriesBurned: 0 }]);
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to log workout details.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!workoutToDelete) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await api.workouts.delete(workoutToDelete);
      setSuccess("Workout record deleted successfully!");
      onRefresh();
      setIsConfirmOpen(false);
      setWorkoutToDelete(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete workout log.");
      setIsConfirmOpen(false);
      setWorkoutToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div id="workout-section" className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-sans font-medium tracking-tight text-white mb-4 flex items-center gap-2">
          <Dumbbell className="w-5 h-5 text-teal-400" />
          Log a New Workout Row
        </h2>

        {error && <div className="bg-red-950/40 border border-red-900 text-red-200 text-sm p-3 rounded-lg mb-4">{error}</div>}
        {success && <div className="bg-emerald-950/40 border border-emerald-900 text-emerald-200 text-sm p-3 rounded-lg mb-4">{success}</div>}

        <form onSubmit={handleSaveWorkout} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Workout Title / Core Focus</label>
              <input
                type="text"
                placeholder="e.g. Leg Day Core Strength, Morning Run"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Logging Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Exercise Movements</h3>
            {exercises.map((ex, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-6 gap-2 bg-slate-950/60 p-3 rounded-lg border border-slate-900 items-end">
                <div className="md:col-span-2">
                  <label className="block text-[10px] text-slate-500 mb-1">Exercise Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Back Squats"
                    value={ex.name}
                    onChange={e => handleUpdateExercise(idx, "name", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Sets</label>
                  <input
                    type="number"
                    min="0"
                    value={ex.sets}
                    onChange={e => handleUpdateExercise(idx, "sets", parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Reps</label>
                  <input
                    type="number"
                    min="0"
                    value={ex.reps}
                    onChange={e => handleUpdateExercise(idx, "reps", parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    min="0"
                    value={ex.weight}
                    onChange={e => handleUpdateExercise(idx, "weight", parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div className="flex gap-2 items-center">
                  <div className="flex-1">
                    <label className="block text-[10px] text-slate-500 mb-1">Time (m)</label>
                    <input
                      type="number"
                      min="0"
                      value={ex.durationMinutes}
                      onChange={e => handleUpdateExercise(idx, "durationMinutes", parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  {exercises.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveExercise(idx)}
                      className="text-red-400 hover:text-red-300 p-1 mb-1 focus:outline-none"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 justify-between">
            <button
              type="button"
              onClick={handleAddExercise}
              className="text-teal-400 hover:text-teal-300 border border-teal-800 hover:border-teal-700 rounded-lg py-1.5 px-3 text-xs flex items-center gap-1.5 focus:outline-none"
            >
              <Plus className="w-3.5 h-3.5" /> Add Exercise Row
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 hover:opacity-90 font-medium rounded-lg py-1.5 px-4 text-xs flex items-center gap-1.5 focus:outline-none disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" /> {loading ? "Logging..." : "Commit Log"}
            </button>
          </div>
        </form>
      </div>

      {/* WORKOUT LOG HISTORY DISPLAY */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-sans font-medium tracking-tight text-white mb-4">Historical Workout Feed</h2>
        {workoutLogs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">No workouts logged yet. Begin committing active summaries above!</p>
        ) : (
          <div className="space-y-4">
            {workoutLogs.map((log) => (
              <div key={log.id || log._id} className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/60 shadow-xs flex flex-col md:flex-row justify-between md:items-start gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-teal-500/10 text-teal-400 text-[10px] uppercase font-bold py-0.5 px-2 rounded-full border border-teal-500/20">Workout</span>
                    <h3 className="text-sm font-semibold text-slate-100">{log.title}</h3>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-teal-500" /> {log.date}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-teal-500" /> {log.totalDuration} minutes</span>
                    <span className="font-mono text-teal-400 font-medium">🔥 {log.totalCaloriesBurned} Kcal burned</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-slate-800/40 mt-2">
                    {log.exercises.map((e, idx) => (
                      <div key={idx} className="bg-slate-950/20 p-2 rounded border border-slate-900 text-xs text-slate-300">
                        <span className="font-medium text-teal-300">{e.name}</span>
                        <div className="flex justify-between text-slate-400 text-[10px] mt-0.5 font-mono">
                          <span>{e.sets} sets x {e.reps} reps ({e.weight}kg)</span>
                          <span>⏲️ {e.durationMinutes}m | 🔥 {e.caloriesBurned}cal</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 self-end md:self-start flex-shrink-0">
                  <button
                    onClick={() => handleStartEdit(log)}
                    className="text-teal-400 hover:bg-teal-950/20 hover:text-teal-300 border border-slate-800 hover:border-teal-900/40 p-1.5 rounded-lg flex items-center justify-center focus:outline-none"
                    title="Edit workout log"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setWorkoutToDelete(log.id || log._id || "");
                      setIsConfirmOpen(true);
                    }}
                    className="text-red-400 hover:bg-red-950/20 hover:text-red-300 border border-slate-800 hover:border-red-900/40 p-1.5 rounded-lg flex items-center justify-center focus:outline-none"
                    title="Delete workout log"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={isConfirmOpen}
        title="Delete Workout"
        message="Are you sure you want to delete this workout?"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setIsConfirmOpen(false);
          setWorkoutToDelete(null);
        }}
        confirmColor="red"
      />

      {/* CUSTOM EDIT WORKOUT MODAL */}
      {isEditOpen && (
        <div id="edit-workout-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div 
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-xs transition-opacity duration-350" 
            onClick={updating ? undefined : () => setIsEditOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-10 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2 select-none">
                <Dumbbell className="w-5 h-5 text-teal-400" />
                Edit Workout Log Entry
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

            <form onSubmit={handleUpdateWorkoutSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {editError && (
                <div className="bg-red-950/40 border border-red-900 text-red-200 text-xs p-3 rounded-lg">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Workout Title / Core Focus</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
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
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Exercise Movements</h4>
                  <button
                    type="button"
                    onClick={handleEditAddExercise}
                    className="text-teal-400 hover:text-teal-300 border border-teal-800 hover:border-teal-700/60 rounded-md py-1 px-2.5 text-[11px] flex items-center gap-1 focus:outline-none"
                  >
                    <Plus className="w-3 h-3" /> Add Movement
                  </button>
                </div>

                <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-1">
                  {editExercises.map((ex, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-slate-950/70 p-3 rounded-lg border border-slate-800/80 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[9px] text-slate-500 mb-1 font-semibold uppercase">Exercise Name</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Back Squats"
                          value={ex.name || ""}
                          onChange={e => handleEditUpdateExercise(idx, "name", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-md py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] text-slate-500 mb-1 font-semibold uppercase">Sets</label>
                        <input
                          type="number"
                          min="0"
                          value={ex.sets || 0}
                          onChange={e => handleEditUpdateExercise(idx, "sets", parseInt(e.target.value) || 0)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-md py-1.5 px-2 text-xs text-slate-100 font-mono text-center focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] text-slate-500 mb-1 font-semibold uppercase">Reps</label>
                        <input
                          type="number"
                          min="0"
                          value={ex.reps || 0}
                          onChange={e => handleEditUpdateExercise(idx, "reps", parseInt(e.target.value) || 0)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-md py-1.5 px-2 text-xs text-slate-100 font-mono text-center focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] text-slate-500 mb-1 font-semibold uppercase">Weight (kg)</label>
                        <input
                          type="number"
                          min="0"
                          value={ex.weight || 0}
                          onChange={e => handleEditUpdateExercise(idx, "weight", parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-md py-1.5 px-2 text-xs text-slate-100 font-mono text-center focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-2 font-mono">
                        <div className="flex-1">
                          <label className="block text-[9px] text-slate-500 mb-1 font-semibold uppercase text-center">Time (m)</label>
                          <input
                            type="number"
                            min="0"
                            value={ex.durationMinutes || 0}
                            onChange={e => handleEditUpdateExercise(idx, "durationMinutes", parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-md py-1.5 px-2 text-xs text-slate-100 text-center focus:outline-none focus:border-teal-500"
                          />
                        </div>
                        {editExercises.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleEditRemoveExercise(idx)}
                            className="text-red-400 hover:text-red-300 p-1 mb-1 focus:outline-none transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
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
                onClick={handleUpdateWorkoutSubmit}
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

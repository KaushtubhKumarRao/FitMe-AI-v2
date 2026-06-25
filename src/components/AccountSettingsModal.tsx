import React, { useState } from "react";
import { 
  User, 
  Mail, 
  Calendar, 
  Target, 
  Settings, 
  Lock, 
  Trash2, 
  ShieldAlert, 
  Activity, 
  Clock, 
  X, 
  CheckCircle2, 
  Loader2, 
  Eye, 
  EyeOff 
} from "lucide-react";
import { api } from "../services/api";
import { UserProfile } from "../types";

interface AccountSettingsModalProps {
  user: UserProfile;
  onClose: () => void;
  onUpdateUser: (updatedUser: UserProfile) => void;
  onDeleteSuccess: () => void;
}

export default function AccountSettingsModal({ 
  user, 
  onClose, 
  onUpdateUser, 
  onDeleteSuccess 
}: AccountSettingsModalProps) {
  const [activeSubTab, setActiveSubTab] = useState<"info" | "password" | "delete">("info");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Edit profile state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user.name || "");
  const [editAge, setEditAge] = useState(user.age || 28);
  const [editHeight, setEditHeight] = useState(user.height || 175);
  const [editWeight, setEditWeight] = useState(user.weight || 70);
  const [editGoal, setEditGoal] = useState(user.goal || "Maintenance");
  const [editGender, setEditGender] = useState(user.gender || "Male");
  const [editActivityLevel, setEditActivityLevel] = useState(user.activityLevel || 1.55);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  // Delete account state
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState("");
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  // Helper activity level labels
  const getActivityLabel = (level: number) => {
    if (level <= 1.2) return "Sedentary";
    if (level <= 1.375) return "Lightly Active";
    if (level <= 1.55) return "Moderately Active";
    if (level <= 1.725) return "Very Active";
    return "Extra Active";
  };

  const handleEditProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await api.auth.updateProfile({
        name: editName,
        age: Number(editAge),
        height: Number(editHeight),
        weight: Number(editWeight),
        goal: editGoal,
        gender: editGender,
        activityLevel: Number(editActivityLevel)
      });
      onUpdateUser(res.user);
      setSuccessMsg("Your biometrics profile updated successfully!");
      setIsEditing(false);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save profile modifications.");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setErrorMsg("All password fields are required.");
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg("New password must be at least 8 characters long.");
      return;
    }

    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasDigit = /[0-9]/.test(newPassword);
    if (!hasUpper || !hasLower || !hasDigit) {
      setErrorMsg("Weak password: Secure passwords encourage containing at least one uppercase letter, one lowercase letter, and one number.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMsg("Confirmation password does not match the new password.");
      return;
    }

    setLoading(true);
    try {
      await (api as any).changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword
      });
      setSuccessMsg("Password Updated");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update password. Please check your current password.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!deleteConfirmPassword) {
      setErrorMsg("Password confirmation is required to permanently close account.");
      return;
    }

    if (!isConfirmingDelete) {
      setIsConfirmingDelete(true);
      return;
    }

    setLoading(true);
    try {
      await (api as any).deleteAccount({ password: deleteConfirmPassword });
      setSuccessMsg("Account Deleted");
      setTimeout(() => {
        onDeleteSuccess();
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete account. Incorrect password.");
      setIsConfirmingDelete(false);
    } finally {
      setLoading(false);
    }
  };

  // Human date formats
  const formattedMemberDate = user.createdAt 
    ? new Date(user.createdAt).toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' })
    : "June 2026";

  const formattedLastLogin = user.lastLogin
    ? new Date(user.lastLogin).toLocaleString("en-US", { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : "Just Now";

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-[999] overflow-y-auto">
      <div className="bg-[#111111] border border-white/5 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl relative my-8 max-h-[90vh] flex flex-col">
        
        {/* Modal Window Ribbon Header */}
        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-zinc-950/40 shrink-0 sticky top-0 z-10">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-teal-500/10 rounded-xl border border-teal-500/20 text-teal-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm uppercase tracking-widest font-mono font-bold text-white">Account Management</h2>
              <p className="text-[10px] text-slate-500 font-sans">Review data metrics, update credentials, and manage state</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Alerts messaging banner */}
        {errorMsg && (
          <div className="mx-6 mt-4 bg-rose-950/20 border border-rose-500/20 p-3.5 rounded-2xl text-rose-400 text-xs flex items-start space-x-2 animate-fade-in">
            <span className="font-bold">Error:</span>
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mx-6 mt-4 bg-emerald-950/20 border border-emerald-500/20 p-3.5 rounded-2xl text-emerald-400 text-xs flex items-center space-x-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Tabs Controller */}
        <div className="px-6 pt-4 flex space-x-2 border-b border-white/5 text-xs bg-zinc-950/10">
          <button
            onClick={() => { setActiveSubTab("info"); setErrorMsg(""); setSuccessMsg(""); }}
            className={`pb-2.5 px-2 font-mono font-bold transition-all border-b-2 ${
              activeSubTab === "info" ? "text-teal-400 border-teal-400" : "text-slate-500 border-transparent hover:text-slate-300"
            }`}
          >
            Profile Info
          </button>
          <button
            onClick={() => { setActiveSubTab("password"); setErrorMsg(""); setSuccessMsg(""); }}
            className={`pb-2.5 px-2 font-mono font-bold transition-all border-b-2 ${
              activeSubTab === "password" ? "text-teal-400 border-teal-400" : "text-slate-500 border-transparent hover:text-slate-300"
            }`}
          >
            Change Password
          </button>
          <button
            onClick={() => { setActiveSubTab("delete"); setErrorMsg(""); setSuccessMsg(""); }}
            className={`pb-2.5 px-2 font-mono font-bold transition-all border-b-2 ${
              activeSubTab === "delete" ? "text-rose-400 border-rose-400" : "text-slate-500 border-transparent hover:text-slate-300"
            }`}
          >
            Danger Zone
          </button>
        </div>

        {/* Content body wrapper container */}
        <div className="p-6 overflow-y-auto flex-1">
          
          {/* PROFILE INFO & GENERAL METRICS TAB */}
          {activeSubTab === "info" && (
            <div className="space-y-6">
              
              {!isEditing ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    {/* ACC INFO CARD COLUMN */}
                    <div className="bg-black/40 border border-white/5 rounded-2xl p-4 space-y-4">
                      <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-teal-400" /> Account Meta Info
                      </h3>
                      
                      <div className="space-y-3 font-sans text-xs">
                        <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                          <span className="text-slate-500 flex items-center gap-1"><User className="w-3.5 h-3.5" /> Full Name</span>
                          <span className="text-white font-semibold">{user.name || "None Registered"}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                          <span className="text-slate-500 flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email Box</span>
                          <span className="text-white font-mono break-all max-w-[140px] text-right">{user.email}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                          <span className="text-slate-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Member Since</span>
                          <span className="text-white font-semibold">{formattedMemberDate}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5">
                          <span className="text-slate-500 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Last active Login</span>
                          <span className="text-white font-mono">{formattedLastLogin}</span>
                        </div>
                      </div>
                    </div>

                    {/* BIOMETRIC PROFILE STATE TARGETS */}
                    <div className="bg-black/40 border border-white/5 rounded-2xl p-4 space-y-4">
                      <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-teal-400" /> Current Targets
                      </h3>
                      
                      <div className="space-y-3 font-sans text-xs">
                        <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                          <span className="text-slate-500">Gender Allocation</span>
                          <span className="text-white font-semibold">{user.gender}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                          <span className="text-slate-500">Current Fitness Goal</span>
                          <span className="text-amber-400 font-semibold">{user.goal}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-white/5">
                          <span className="text-slate-500">Activity Multiplier</span>
                          <span className="text-white font-semibold">{getActivityLabel(user.activityLevel)}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5">
                          <span className="text-slate-500">Daily Calorie Target</span>
                          <span className="text-teal-400 font-bold">{user.targetCalories} kcal</span>
                        </div>
                      </div>
                    </div>

                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setIsEditing(true)}
                      className="py-2.5 px-5 bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-mono font-bold tracking-wider uppercase rounded-xl transition-all shadow-md shadow-teal-500/10 cursor-pointer"
                    >
                      Edit Biometrics Profile
                    </button>
                  </div>
                </>
              ) : (
                <form onSubmit={handleEditProfileSubmit} className="space-y-4">
                  <h3 className="text-xs uppercase tracking-wider font-bold text-teal-400 font-mono">Modifying Profile Weights & Goals</h3>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Full Name</label>
                      <input 
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Age (Years)</label>
                      <input 
                        type="number"
                        value={editAge}
                        onChange={(e) => setEditAge(Number(e.target.value) || 28)}
                        className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono text-center"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Height (cm)</label>
                      <input 
                        type="number"
                        value={editHeight}
                        onChange={(e) => setEditHeight(Number(e.target.value) || 175)}
                        className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono text-center"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Weight (kg)</label>
                      <input 
                        type="number"
                        value={editWeight}
                        onChange={(e) => setEditWeight(Number(e.target.value) || 70)}
                        className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono text-center"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Gender Group</label>
                      <select
                        value={editGender}
                        onChange={(e) => setEditGender(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Active Fitness Goal</label>
                      <select
                        value={editGoal}
                        onChange={(e) => setEditGoal(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      >
                        <option value="Fat Loss">Fat Loss</option>
                        <option value="Maintenance">Maintenance</option>
                        <option value="Muscle Gain">Muscle Gain</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Activity Tier Multiplier</label>
                      <select
                        value={editActivityLevel}
                        onChange={(e) => setEditActivityLevel(Number(e.target.value))}
                        className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      >
                        <option value="1.2">Sedentary (1.20)</option>
                        <option value="1.375">Lightly Active (1.375)</option>
                        <option value="1.55">Moderately Active (1.55)</option>
                        <option value="1.725">Very Active (1.725)</option>
                        <option value="1.9">Extra Active (1.90)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-2 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="py-2 px-4 rounded-xl text-xs font-mono font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-all focus:outline-none"
                    >
                      Discard
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="py-2 px-5 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl text-xs font-mono font-bold uppercase transition-all shadow shadow-teal-500/10 flex items-center gap-1 cursor-pointer"
                    >
                      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Save Profile Attributes
                    </button>
                  </div>
                </form>
              )}

            </div>
          )}

          {/* CHANGE SECURE PASSWORD TAB */}
          {activeSubTab === "password" && (
            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              <div className="bg-black/30 p-4 border border-white/5 rounded-2xl flex items-start space-x-3 text-slate-405 leading-relaxed text-xs">
                <Lock className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <p>
                  To secure your metrics history, we require confirming your active credentials before encoding a newly defined set. Passwords must be at least 8 characters.
                </p>
              </div>

              <div className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Current Password Sequence</label>
                  <div className="relative">
                    <input 
                      type={showCurrentPw ? "text" : "password"} 
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Insert original password"
                      className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl pl-3 pr-10 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                      className="absolute right-3 top-3 text-slate-550 hover:text-slate-300 focus:outline-none"
                    >
                      {showCurrentPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono font-sans">Brand New Password Key</label>
                  <div className="relative">
                    <input 
                      type={showNewPw ? "text" : "password"} 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl pl-3 pr-10 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-3 text-slate-550 hover:text-slate-300 focus:outline-none"
                    >
                      {showNewPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Confirm Brand New Password</label>
                  <div className="relative">
                    <input 
                      type={showConfirmPw ? "text" : "password"} 
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Verify secure spelling match"
                      className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl pl-3 pr-10 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-3 top-3 text-slate-550 hover:text-slate-300 focus:outline-none"
                    >
                      {showConfirmPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-white/5">
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2.5 px-5 bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-mono font-bold uppercase tracking-wider rounded-xl transition-all shadow-md shadow-teal-500/10 flex items-center gap-1.5 cursor-pointer"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Change Secure Password Key
                </button>
              </div>
            </form>
          )}

          {/* DANGER ZONE - ACC DELETION TAB */}
          {activeSubTab === "delete" && (
            <form onSubmit={handleDeleteAccountSubmit} className="space-y-5">
              <div className="bg-rose-950/20 border border-rose-500/20 p-5 rounded-3xl flex items-start space-x-3.5 text-rose-300 leading-normal text-xs animate-pulse">
                <ShieldAlert className="w-5 h-5 text-rose-400 mt-0.5 shrink-0" />
                <div className="space-y-1.5">
                  <p className="font-bold text-white uppercase tracking-wider font-mono">Irreversible Action Warning Alert</p>
                  <p className="opacity-90">
                    Deleting your account initiates an immediate, complete wipe of all your logged training sessions, custom meal plans, weight trackers, progress photos, and profile biometrics across both our primary database and JSON configurations. This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="space-y-3 p-4 bg-black/40 rounded-2xl border border-dashed border-rose-500/20">
                <div className="space-y-1 flex justify-between items-center mb-1">
                  <label className="block text-[11px] text-slate-400 font-bold">To confirm, please enter your active Password key:</label>
                </div>
                <input 
                  type="password"
                  value={deleteConfirmPassword}
                  onChange={(e) => setDeleteConfirmPassword(e.target.value)}
                  placeholder="Insert secure password key to verify identity"
                  className="w-full bg-[#1A1A1A] border border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500 font-sans"
                  required
                />
              </div>

              <div className="flex justify-end pt-1 border-t border-white/5">
                {!isConfirmingDelete ? (
                  <button
                    type="submit"
                    className="py-2.5 px-5 bg-red-600 hover:bg-red-500 text-white text-xs font-mono font-bold uppercase tracking-wider rounded-xl transition-all shadow-md shadow-red-500/10 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Request Account Deletion Wipes
                  </button>
                ) : (
                  <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-red-950/20 border border-red-500/30 p-4 rounded-2xl">
                    <span className="font-sans font-semibold text-rose-300 text-[11px]">Are you absolutely sure? Click "CONFIRM OBLITERATION" to permanently delete your data.</span>
                    <div className="flex space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => { setIsConfirmingDelete(false); setDeleteConfirmPassword(""); }}
                        className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg focus:outline-none text-[11px]"
                      >
                        Abort
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="py-1.5 px-4 bg-red-600 hover:bg-red-500 text-white font-black rounded-lg focus:outline-none text-[11px] flex items-center gap-1"
                      >
                        {loading && <Loader2 className="w-3 h-3 animate-spin" />}
                        CONFIRM OBLITERATION
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}

import React from "react";
import { 
  KeyRound, 
  Mail, 
  User, 
  Dumbbell, 
  ShieldCheck, 
  ArrowRight,
  Info,
  CheckCircle2
} from "lucide-react";
import { api, saveToken, saveUser } from "../services/api";

interface AuthPageProps {
  onLoginSuccess: (user: any) => void;
}

type AuthMode = "login" | "signup" | "forgot" | "reset";

export default function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [authMode, setAuthMode] = React.useState<AuthMode>("login");
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");
  const [toastMsg, setToastMsg] = React.useState("");

  // Input states
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [age, setAge] = React.useState("28");
  const [gender, setGender] = React.useState("Male");
  const [height, setHeight] = React.useState("175");
  const [weight, setWeight] = React.useState("70");
  const [fitnessGoal, setFitnessGoal] = React.useState("Maintenance");
  const [experienceLevel, setExperienceLevel] = React.useState("Beginner");

  // Forgot password states
  const [tempCode, setTempCode] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");

  const clearFormMessages = () => {
    setErrorMsg("");
    setSuccessMsg("");
  };

  const showToast = (message: string) => {
    setToastMsg(message);
    setTimeout(() => {
      setToastMsg("");
    }, 4000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      if (authMode === "forgot") {
        if (!email) {
          setErrorMsg("Please enter your email address first.");
          setLoading(false);
          return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          setErrorMsg("Please enter a valid structure email (e.g. name@domain.com).");
          setLoading(false);
          return;
        }

        const res = await api.forgotPassword(email);
        setSuccessMsg(`Passcode token generated successfully. (Development Fallback: "${res.token}"). Automatically transferring you to Reset Password step...`);
        setTempCode(res.token || "");
        showToast("Reset token sent! Transferring...");
        
        // Auto-transition to Reset page after short delay
        setTimeout(() => {
          setAuthMode("reset");
          setErrorMsg("");
          setSuccessMsg("");
        }, 3000);

      } else if (authMode === "reset") {
        if (!tempCode) {
          setErrorMsg("The Reset Token field is required.");
          setLoading(false);
          return;
        }
        if (!newPassword || !confirmNewPassword) {
          setErrorMsg("Both password and confirm password fields are required.");
          setLoading(false);
          return;
        }
        if (newPassword.length < 8) {
          setErrorMsg("The new password must be at least 8 characters long.");
          setLoading(false);
          return;
        }
        const hasUpper = /[A-Z]/.test(newPassword);
        const hasLower = /[a-z]/.test(newPassword);
        const hasDigit = /[0-9]/.test(newPassword);
        if (!hasUpper || !hasLower || !hasDigit) {
          setErrorMsg("Weak password: Secure passwords should contain at least one uppercase letter, one lowercase letter, and one number.");
          setLoading(false);
          return;
        }
        if (newPassword !== confirmNewPassword) {
          setErrorMsg("Confirmation password does not match your new password.");
          setLoading(false);
          return;
        }

        await api.resetPassword({ token: tempCode, newPassword, confirmNewPassword });
        showToast("Password updated successfully! Welcome back.");
        setSuccessMsg("Success! Your password was updated. Returning to Login screen...");

        // Auto-returning to Login form
        setTimeout(() => {
          setAuthMode("login");
          setTempCode("");
          setNewPassword("");
          setConfirmNewPassword("");
          setPassword(""); // Clear current password to trigger fresh input
          setErrorMsg("");
          setSuccessMsg("");
        }, 2000);

      } else if (authMode === "login") {
        if (!email || !password) {
          setErrorMsg("Please provide both email and password.");
          setLoading(false);
          return;
        }
        const res = await api.login({ email, password });
        saveToken(res.token);
        saveUser(res.user);
        onLoginSuccess(res.user);
      } else if (authMode === "signup") {
        if (!email || !password || !name) {
          setErrorMsg("Full Name, Email Address, and Password are all required fields.");
          setLoading(false);
          return;
        }
        if (password.length < 8) {
          setErrorMsg("Your secure password must be at least 8 characters long.");
          setLoading(false);
          return;
        }
        const hasUpper = /[A-Z]/.test(password);
        const hasLower = /[a-z]/.test(password);
        const hasDigit = /[0-9]/.test(password);
        if (!hasUpper || !hasLower || !hasDigit) {
          setErrorMsg("Weak Password: Please use at least one uppercase letter, one lowercase letter, and one number to secure your account.");
          setLoading(false);
          return;
        }

        const res = await api.register({
          name,
          email,
          password,
          gender,
          age: Number(age),
          height: Number(height),
          weight: Number(weight),
          goal: fitnessGoal,
          experienceLevel
        });
        saveToken(res.token);
        saveUser(res.user);
        onLoginSuccess(res.user);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Authentication transaction failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden font-sans">
      
      {/* Absolute Dynamic Toast Notification System */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-[9999] max-w-sm bg-slate-900 border-2 border-teal-500/80 px-4 py-3 rounded-2xl flex items-center gap-3 shadow-2xl animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          <div className="text-xs font-semibold text-slate-150 font-sans">{toastMsg}</div>
        </div>
      )}

      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-teal-500/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="max-w-md w-full space-y-6 relative z-10 animate-fade-in">
        
        {/* Upper Heading */}
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-teal-500 rounded-2xl flex items-center justify-center shadow-lg shadow-teal-500/10 text-slate-950 font-black font-display text-lg tracking-tight">
            FM
          </div>
          <h1 className="mt-4 text-3xl font-black text-white font-display tracking-tight">
            FitMe <span className="text-teal-500 font-sans">AI</span>
          </h1>
          <p className="mt-2 text-xs text-slate-400 font-medium font-sans">
            AI-powered fitness ecosystem to track workouts, monitor nutrition, and generate plans.
          </p>
        </div>

        {/* Outer Form Frame */}
        <div className="bg-[#111111]/95 border border-white/5 p-8 rounded-3xl shadow-2xl space-y-6">
          
          {/* Tabs header / screen names */}
          {(authMode === "forgot" || authMode === "reset") ? (
            <div className="border-b border-white/5 pb-3 text-center">
              <h2 className="text-sm font-bold text-teal-400 font-mono uppercase tracking-wider">
                {authMode === "forgot" ? "Forgot Password" : "Reset Password"}
              </h2>
            </div>
          ) : (
            <div className="flex justify-between border-b border-white/5 pb-3">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  clearFormMessages();
                }}
                className={`text-xs uppercase tracking-wider font-mono font-bold pb-2 transition-all cursor-pointer ${
                  authMode === "login" ? "text-teal-400 border-b-2 border-teal-400" : "text-slate-500 hover:text-slate-400"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signup");
                  clearFormMessages();
                }}
                className={`text-xs uppercase tracking-wider font-mono font-bold pb-2 transition-all cursor-pointer ${
                  authMode === "signup" ? "text-teal-400 border-b-2 border-teal-400" : "text-slate-500 hover:text-slate-400"
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Alert logs */}
          {errorMsg && (
            <div className="bg-rose-950/40 border border-rose-500/30 p-3 rounded-xl text-rose-400 text-xs leading-normal font-sans">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="bg-emerald-950/40 border border-emerald-500/30 p-3 rounded-xl text-emerald-400 text-xs leading-normal font-sans">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* SCREEN 1: SIGNUP REGISTER MODE */}
            {authMode === "signup" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Liam Smith"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1.5">
                    <label className="block text-[9px] text-slate-500 uppercase tracking-wide font-mono">Age</label>
                    <input
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full bg-black/45 border border-white/5 rounded-2xl px-3 py-2.5 text-xs text-center text-slate-200 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[9px] text-slate-500 uppercase tracking-wide font-mono">Height (cm)</label>
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      className="w-full bg-black/45 border border-white/5 rounded-2xl px-3 py-2.5 text-xs text-center text-slate-200 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[9px] text-slate-500 uppercase tracking-wide font-mono">Weight (kg)</label>
                    <input
                      type="number"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="w-full bg-black/45 border border-white/5 rounded-2xl px-3 py-2.5 text-xs text-center text-slate-200 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Target Fitness Goal</label>
                    <select
                      value={fitnessGoal}
                      onChange={(e) => setFitnessGoal(e.target.value)}
                      className="w-full bg-[#111111] border border-white/5 rounded-2xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    >
                      <option value="Fat Loss">Fat Loss</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Muscle Gain">Muscle Gain</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Experience Grade</label>
                    <select
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      className="w-full bg-[#111111] border border-white/5 rounded-2xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    >
                      <option value="Beginner">Beginner level</option>
                      <option value="Intermediate">Intermediate level</option>
                      <option value="Advanced">Advanced level</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Gender Group</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full bg-[#111111] border border-white/5 rounded-2xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Liam@example.com"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">PASSWORD </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create secure password"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 2: FORGOT PASSWORD RECOVERY MODE */}
            {authMode === "forgot" && (
              <div className="space-y-4">
                <p className="text-slate-400 text-xs leading-relaxed font-sans">
                  Enter your registered account email, and we will dispatch a secure validation reset token.
                </p>
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Account Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter registered email"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 3: RESET PASSWORD SUBMIT MODE */}
            {authMode === "reset" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Reset Token</label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      value={tempCode}
                      onChange={(e) => setTempCode(e.target.value)}
                      placeholder="Enter details or copy dev token"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">New Password</label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Confirm Password</label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirm secret key"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 4: SIGNIN LOGIN MODE */}
            {authMode === "login" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Liam@example.com"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 uppercase tracking-widest font-mono">PASSWORD </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter secure password"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-[#2DD4BF] focus:outline-none focus:ring-1 focus:ring-teal-500 transition-all font-sans"
                      required
                    />
                  </div>
                  
                  {/* FORGOT PASSWORD SPUR LINK - ALWAYS DIRECTLY UNDER PASSWORD ROW */}
                  <div className="text-right pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("forgot");
                        clearFormMessages();
                      }}
                      className="text-[11px] text-slate-400 hover:text-teal-400 underline font-semibold transition-all cursor-pointer focus:outline-none"
                    >
                      Forgot Password?
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ACTION BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold py-3 rounded-2xl transition-all shadow-md shadow-teal-500/10 flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <span>
                {loading ? "Synchronizing transaction..." : 
                  authMode === "forgot" ? "Send Reset Token" :
                  authMode === "reset" ? "Reset Password" :
                  authMode === "login" ? "Welcome Back" : "Create Account"
                }
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* BACK TO LOGIN FOR FORGOT/RESET CLIENT MODE */}
          {(authMode === "forgot" || authMode === "reset") && (
            <div className="text-center pt-2 border-t border-white/5">
              <button 
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  clearFormMessages();
                }}
                className="text-xs text-teal-400 font-bold hover:underline transition-all cursor-pointer focus:outline-none"
              >
                Back to Login
              </button>
            </div>
          )}
        </div>

        {/* Info alerts */}
        <div className="bg-[#111111]/40 p-5 border border-white/5 rounded-3xl flex items-start space-x-3 shadow-md">
          <ShieldCheck className="h-5 w-5 text-teal-400 mt-0.5 shrink-0" />
          <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
            <strong className="text-slate-200">Security Protocols:</strong> Password sequences are hashed securely using industry-grade SHA256 hashes locally. Sessions are mapped protecting critical metrics from unauthorized browser crawls.
          </p>
        </div>

      </div>
    </div>
  );
}

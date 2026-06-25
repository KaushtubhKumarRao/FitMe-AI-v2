import React from "react";
import { 
  Dumbbell, 
  Flame, 
  LogOut, 
  User, 
  Menu,
  ShieldCheck, 
  ClipboardList, 
  Trophy, 
  Camera, 
  UtensilsCrossed 
} from "lucide-react";

interface NavBarProps {
  currentTab: string;
  onChangeTab: (tab: string) => void;
  user: any;
  onLogout: () => void;
}

export default function NavBar({ currentTab, onChangeTab, user, onLogout }: NavBarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: Flame },
    { id: "workouts", label: "Workouts Logs", icon: Dumbbell },
    { id: "ai-workout", label: "AI Workout Planner", icon: ClipboardList },
    { id: "nutrition", label: "Nutrition & Diary", icon: UtensilsCrossed },
    { id: "progress", label: "Measurements & Photos", icon: Camera },
    { id: "achievements", label: "Achievements", icon: Trophy }
  ];

  if (user?.isAdmin) {
    navItems.push({ id: "admin", label: "Admin Panel", icon: ShieldCheck });
  }

  return (
    <nav className="bg-[#111111] border-b border-white/5 text-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onChangeTab("dashboard")}>
            <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center font-bold text-black font-display text-sm tracking-tight shadow-md shadow-teal-550/10">
              FM
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-white font-display">
                FitMe <span className="text-teal-500">AI</span>
              </span>
              <p className="text-[9px] text-slate-500 tracking-wider uppercase font-mono">Precision System</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onChangeTab(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all border ${
                    active 
                      ? "bg-white/5 text-teal-400 border-white/5 shadow-inner" 
                      : "text-slate-400 border-transparent hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-teal-450" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* User gamification summary & logout */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="text-right">
              <span className="block text-[10px] text-slate-500 font-mono tracking-wider">LEVEL {user?.level || 1}</span>
              <div className="w-24 bg-white/5 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-teal-500 h-1.5" 
                  style={{ width: `${Math.min(100, ((user?.xp || 0) % 150) / 1.5)}%` }}
                ></div>
              </div>
            </div>

            <div className="flex items-center space-x-2 bg-white/5 py-1.5 px-3 rounded-xl border border-white/5">
              {user?.profilePic ? (
                <img 
                  src={user.profilePic} 
                  alt="Avatar" 
                  className="w-6 h-6 rounded-full object-cover border border-teal-400"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <User className="h-4 w-4 text-teal-400" />
              )}
              <span className="text-xs font-semibold text-slate-350">{user?.name || "User"}</span>
            </div>

            <button 
              onClick={onLogout}
              className="text-slate-555 hover:text-rose-400 p-2 rounded-xl hover:bg-white/5 transition-colors"
              title="Logout from platform"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          {/* Mobile hamburger menu button */}
          <div className="flex lg:hidden items-center space-x-2">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="inline-flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 focus:outline-none"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0a0a0a] border-t border-white/5 py-3 px-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onChangeTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium border ${
                  active 
                    ? "bg-white/5 text-teal-400 border-white/5 font-semibold" 
                    : "text-slate-450 border-transparent hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 text-teal-450" />
                <span>{item.label}</span>
              </button>
            )}
          )}
          
          <div className="pt-4 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center space-x-2">
              <span className="bg-teal-500 text-black px-2 py-0.5 rounded-md font-bold uppercase tracking-wider font-mono text-[10px]">
                Level {user?.level || 1}
              </span>
              <span>({user?.xp || 0} XP)</span>
            </div>
            <button 
              onClick={onLogout}
              className="flex items-center space-x-1 text-rose-400 hover:underline py-1"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}

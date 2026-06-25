import React from "react";
import { 
  Trophy, 
  Flame, 
  Award, 
  Activity, 
  Apple, 
  Camera, 
  Heart,
  ChevronRight,
  Info 
} from "lucide-react";

interface AchievementsTabProps {
  metrics: any;
  streaks: any;
  badges: any[];
  workouts: any[];
  foodLogs: any[];
  photos: any[];
}

export default function AchievementsTab({ metrics, streaks, badges, workouts, foodLogs, photos }: AchievementsTabProps) {
  
  // Entire global presets
  const masterAchievements = [
    { id: "ach_first_workout", name: "First Step Taken", description: "Log your first workout session", xpReward: 100, badgeIcon: Activity, targetCount: 1, currentCount: workouts.length },
    { id: "ach_10_workouts", name: "Dedicated Athlete", description: "Complete 10 total logged workouts", xpReward: 1000, badgeIcon: Award, targetCount: 10, currentCount: workouts.length },
    { id: "ach_nutrition_logged", name: "Mindful Eater", description: "Log 5 meals in your diary", xpReward: 200, badgeIcon: Apple, targetCount: 5, currentCount: foodLogs.length },
    { id: "ach_photo_upload", name: "Visual Growth", description: "Log your first progress photo asset", xpReward: 300, badgeIcon: Camera, targetCount: 1, currentCount: photos.length },
    { id: "ach_workout_streak_7", name: "Consistent Warrior", description: "Achieve a 7-day workout streak", xpReward: 500, badgeIcon: Flame, targetCount: 7, currentCount: streaks?.workoutStreak || 0 },
    { id: "ach_bmi_normal", name: "Balanced Health", description: "Log measurements showing details of Healthy BMI status (18.5 - 24.9)", xpReward: 400, badgeIcon: Heart, targetCount: 1, currentCount: metrics?.bmi && metrics.bmi >= 18.5 && metrics.bmi <= 24.9 ? 1 : 0 },
  ];

  const calculateProgressPercent = (current: number, target: number) => {
    return Math.min(100, Math.round((current / target) * 100));
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      
      {/* Title block */}
      <div className="bg-[#111111] border border-white/5 p-6 rounded-3xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center space-x-2.5 font-display tracking-tight">
            <Trophy className="h-5 w-5 text-teal-400" />
            <span>Streaks, Badges & Gamification</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-sans">Unlock high XP rewards, increase user levels, and monitor daily logging consistencies.</p>
        </div>

        {/* Level and XP meters banner */}
        <div className="bg-black/40 p-4 rounded-2xl border border-white/5 flex items-center space-x-4 w-full md:w-auto shadow-md">
          <div className="bg-teal-500 text-[#0c0d0e] p-2.5 px-3 rounded-2xl font-mono font-black text-center leading-none">
            <span className="block text-[8px] uppercase tracking-widest text-[#0c0d0e]/70">Lvl</span>
            <span className="text-xl inline-block mt-0.5">{metrics?.level || 1}</span>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-400 block font-sans">Total Accumulated Experience</span>
            <span className="text-md font-bold text-slate-100 font-sans">{metrics?.xp || 0} XP Points</span>
            <div className="w-36 bg-black/60 h-1.5 rounded-full mt-1.5 overflow-hidden border border-white/5">
              <div 
                className="bg-teal-450 h-1.5" 
                style={{ width: `${Math.min(100, ((metrics?.xp || 0) % 150) / 1.5)}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* STREAKS AUDIT BOX */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111111] border border-white/5 p-4.5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-baseline mb-1.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest font-mono">Workouts streak</span>
            <span className="text-sm font-extrabold text-rose-400 font-mono">{streaks?.workoutStreak || 0} days</span>
          </div>
          <div className="w-full bg-black/45 h-1.5 rounded-full overflow-hidden">
            <div className="bg-[#f43f5e] h-1.5 rounded-full" style={{ width: `${Math.min(100, (streaks?.workoutStreak || 0) * 14)}%` }}></div>
          </div>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4.5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-baseline mb-1.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest font-mono">Nutrition logging streak</span>
            <span className="text-sm font-extrabold text-teal-400 font-mono">{streaks?.nutritionStreak || 0} days</span>
          </div>
          <div className="w-full bg-black/45 h-1.5 rounded-full overflow-hidden">
            <div className="bg-teal-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, (streaks?.nutritionStreak || 0) * 14)}%` }}></div>
          </div>
        </div>

        <div className="bg-[#111111] border border-white/5 p-4.5 rounded-2xl shadow-sm">
          <div className="flex justify-between items-baseline mb-1.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest font-mono">Weight logs streak</span>
            <span className="text-sm font-extrabold text-[#a855f7] font-mono">{streaks?.weightTrackerStreak || 0} days</span>
          </div>
          <div className="w-full bg-black/45 h-1.5 rounded-full overflow-hidden">
            <div className="bg-[#a855f7] h-1.5 rounded-full" style={{ width: `${Math.min(100, (streaks?.weightTrackerStreak || 0) * 14)}%` }}></div>
          </div>
        </div>
      </div>

      {/* CORE ACHIEVEMENTS LIST */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center space-x-1.5">
          <Award className="h-4 w-4 text-teal-400" />
          <span>Accomplished Accolades Badge Book</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {masterAchievements.map((ach) => {
            const Icon = ach.badgeIcon;
            const unlocked = badges.some(b => b.id === ach.id);
            const progress = calculateProgressPercent(ach.currentCount, ach.targetCount);

            return (
              <div 
                key={ach.id} 
                className={`p-5 rounded-3xl border transition-all flex items-start space-x-4 ${
                  unlocked 
                    ? "bg-black/30 border-teal-500/10 hover:border-teal-500/25" 
                    : "bg-[#111111]/40 border-white/5 opacity-60 grayscale hover:grayscale-0"
                }`}
              >
                <div className={`p-3 rounded-2xl border ${
                  unlocked ? "bg-teal-500/15 text-teal-400 border-teal-500/20" : "bg-black/40 text-slate-500 border-white/5"
                }`}>
                  <Icon className="h-6 w-6" />
                </div>

                <div className="flex-1 space-y-2.5 min-w-0">
                  <div className="flex justify-between items-center gap-1">
                    <h4 className="text-sm font-bold text-slate-100 leading-tight truncate">{ach.name}</h4>
                    <span className="text-[9px] bg-black/60 px-2 py-0.5 rounded-full font-mono text-teal-400 border border-teal-500/10 font-bold uppercase tracking-wider">
                      +{ach.xpReward} XP
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 leading-normal mb-1">{ach.description}</p>

                  {/* Progress tracker state */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] text-slate-550 font-mono">
                      <span>Status: {ach.currentCount} / {ach.targetCount}</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="w-full bg-black/65 h-1.5 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={`h-1.5 rounded-full ${unlocked ? "bg-teal-400" : "bg-indigo-500"}`} 
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}

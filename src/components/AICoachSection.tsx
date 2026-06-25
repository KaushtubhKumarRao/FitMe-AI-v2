import React, { useState, useEffect, useRef } from "react";
import { UserProfile, WorkoutPlan, MealPlan, WorkoutLog, FoodLog, UserStreak, BodyMeasurement } from "../types";
import { api } from "../services/api";
import { calculateBiometrics } from "../utils/biometrics";
import { Sparkles, Send, Trash2, Dumbbell, Apple, AlertCircle, RefreshCw, Zap, User, BrainCircuit, Pencil, Copy, RotateCw, Check, X } from "lucide-react";

interface AICoachSectionProps {
  user: UserProfile;
  workoutPlans: WorkoutPlan[];
  mealPlans: MealPlan[];
  workoutLogs: WorkoutLog[];
  foodLogs: FoodLog[];
  streak?: UserStreak;
  measurements?: BodyMeasurement[];
  onRefresh: () => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "coach";
  text: string;
  timestamp: string;
}

// PROGRAMMATIC DETAILED DETERMINISTIC FALLBACK GENERATOR ENGINE
function generateProceduralCoachResponse(message: string, context: any): string {
  const profile = context.userProfile || {};
  const nutrition = context.nutritionData || {};
  const workouts = context.workoutData || {};
  const metrics = context.bodyMetrics || {};

  const profileEngine = calculateBiometrics({
    weight: profile.weight,
    height: profile.height,
    age: profile.age,
    gender: profile.gender,
    goal: profile.goal,
    activityLevel: profile.activityLevel || 1.375
  });

  const userGoal = profile.goal || "Weight Maintenance";
  const userWeight = profile.weight || 70;
  const userHeight = profile.height || 170;
  const userAge = profile.age || 25;
  const userBmr = profile.bmr || profileEngine.bmr;
  const userTdee = profile.tdee || profileEngine.tdee;
  const userCaloriesTarget = profile.targetCalories || profileEngine.targetCalories;
  const userProteinTarget = profile.targetProtein || profileEngine.targetProtein;
  const userCarbTarget = profile.targetCarbs || profileEngine.targetCarbs;
  const userFatTarget = profile.targetFat || profileEngine.targetFat;

  const msgLower = (message || "").toLowerCase();

  // WORKOUT CALCULATIONS
  const recentWorkouts = workouts.last7DaysTrainingHistory || [];
  const weeklyFreq = workouts.weeklyWorkoutFrequency ?? recentWorkouts.length ?? 0;
  const completedCount = workouts.completedWorkouts?.length || 0;
  const plannedCount = workouts.plannedWorkouts?.length || 3;
  const workoutStreak = workouts.workoutStreak || 0;

  // Compliance calculations
  const complianceScore = plannedCount > 0 ? Math.min(100, Math.round((completedCount / plannedCount) * 100)) : 100;
  const missedSessions = Math.max(0, plannedCount - completedCount);

  // Muscle mapping and volume
  let totalExercisesCount = 0;
  let totalSets = 0;
  let totalVolume = 0;
  let totalDurationSum = 0;

  const musclesLogged: { [key: string]: number } = { Chest: 0, Back: 0, Legs: 0, Shoulders: 0, Arms: 0, Core: 0 };
  const rawCompleted = workouts.completedWorkouts || [];

  rawCompleted.forEach((w: any) => {
    totalDurationSum += w.totalDuration || w.duration || 45;
    const exercisesList = w.exercises || [];
    exercisesList.forEach((ex: any) => {
      const name = (ex.name || "").toLowerCase();
      totalExercisesCount++;
      totalSets += ex.sets || 3;
      totalVolume += (ex.sets || 3) * (ex.reps || 10) * (ex.weight || 20);

      // Map to muscle groups
      if (name.includes("bench") || name.includes("press") || name.includes("pushup") || name.includes("chest") || name.includes("fly")) {
        if (name.includes("shoulder") || name.includes("overhead") || name.includes("military")) {
          musclesLogged["Shoulders"] += ex.sets || 3;
        } else {
          musclesLogged["Chest"] += ex.sets || 3;
        }
      } else if (name.includes("row") || name.includes("pullup") || name.includes("pulldown") || name.includes("back") || name.includes("deadlift") || name.includes("lats")) {
        musclesLogged["Back"] += ex.sets || 3;
      } else if (name.includes("squat") || name.includes("lunge") || name.includes("leg") || name.includes("quad") || name.includes("hamstring") || name.includes("calf") || name.includes("glute")) {
        musclesLogged["Legs"] += ex.sets || 3;
      } else if (name.includes("curl") || name.includes("tricep") || name.includes("bicep") || name.includes("extension") || name.includes("arm") || name.includes("pushdown")) {
        musclesLogged["Arms"] += ex.sets || 3;
      } else if (name.includes("plank") || name.includes("crunch") || name.includes("abs") || name.includes("situp") || name.includes("core")) {
        musclesLogged["Core"] += ex.sets || 3;
      } else {
        musclesLogged["Legs"] += 1;
      }
    });
  });

  const avgDuration = completedCount > 0 ? Math.round(totalDurationSum / completedCount) : 45;

  // Recovery spacing description
  const spacingDesc = weeklyFreq >= 4 
    ? "Highly optimized spacing with adequate rest cycles between high-intensity physical blocks."
    : weeklyFreq === 0
    ? "Critical alert: No training sessions completed. Inadequate stimulus logged in the past week."
    : "Moderate pacing. Spacing gaps between physical stimuli exceed the optimal 72-hour anabolic recovery window.";

  const missedMuscles: string[] = [];
  Object.keys(musclesLogged).forEach(m => {
    if (musclesLogged[m] === 0) missedMuscles.push(m);
  });

  // What to ADD, REDUCE, or remain UNCHANGED
  let workoutAdds = "";
  let workoutReduces = "";
  let workoutUnchanged = "";

  if (userGoal.toLowerCase().includes("loss") || userGoal.toLowerCase().includes("cut")) {
    workoutAdds = "* **Add**: 2 sessions of Low-Intensity Steady State (LISS) cardio (25-30 mins) to enhance lipid mobilization and metabolic output.\n";
    workoutReduces = "* **Reduce**: Redundant leg machines that trigger excessive localized fatiguing without substantial systemic calorie burn.\n";
    workoutUnchanged = "* **Remain Unchanged**: Multi-joint primary lifts (Squats/Presses) to safeguard neural muscle activation and lean density.";
  } else {
    workoutAdds = "* **Add**: Targeted posterior heavy carries (such as farmers walks) to build core load stability and structural posture.\n";
    workoutReduces = "* **Reduce**: High intensity cardiorespiratory circuits that interfere with raw skeletal hypertrophy pathways.\n";
    workoutUnchanged = "* **Remain Unchanged**: Primary hypertrophic strength splits and target lift programs.";
  }

  // NUTRITION CALCULATIONS
  const averageCalories = nutrition.weeklyAverageIntake?.averageCalories ?? nutrition.todayCalories ?? 0;
  const averageProtein = nutrition.weeklyAverageIntake?.averageProtein ?? nutrition.todayProtein ?? 0;
  const averageCarbs = nutrition.weeklyAverageIntake?.averageCarbs ?? nutrition.todayCarbs ?? 0;
  const averageFat = nutrition.weeklyAverageIntake?.averageFat ?? nutrition.todayFat ?? 0;

  const calorieDiff = Math.round(averageCalories - userCaloriesTarget);
  const proteinDiff = Math.round(averageProtein - userProteinTarget);

  const calStatusText = calorieDiff > 100 ? `${calorieDiff} kcal Surplus` : calorieDiff < -100 ? `${Math.abs(calorieDiff)} kcal Deficit` : "Balanced Energy Target";
  const proteinStatusText = proteinDiff > 10 ? `${proteinDiff}g Surplus` : proteinDiff < -10 ? `${Math.abs(proteinDiff)}g Deficit` : "Fully Balanced Protein";

  // Macronutrient balance score (0-100)
  const calorieScore = Math.max(0, 100 - Math.min(100, Math.round((Math.abs(calorieDiff) / userCaloriesTarget) * 100)));
  const proteinScore = Math.max(0, 100 - Math.min(100, Math.round((Math.abs(proteinDiff) / userProteinTarget) * 100)));
  const macroBalanceScore = Math.round((calorieScore * 0.4) + (proteinScore * 0.6));

  // Weight progression trend
  const weightTrend = metrics.weightTrend || "Stable (No clear trend detected yet)";

  // Diet Modification Engine mapping
  let dietAdd = "";
  let dietRemove = "";
  let dietIncrease = "";
  let dietDecrease = "";

  if (proteinDiff < -15) {
    dietAdd = `**ADD**: 170g of skinless chicken breast, 200g of pasteurized egg whites, or 1.5 scoops of high-purity whey isolate (supplying ~40g of lean protein).`;
    dietIncrease = `**INCREASE**: Protein targets by adding 250g of organic low-fat greek yogurt to fuel structural recovery before sleep.`;
  } else {
    dietAdd = `**ADD**: Leafy green microelements (e.g. 150g of steamed broccoli or baby spinach) to back crucial cellular zinc and magnesium enzymes.`;
    dietIncrease = `**INCREASE**: Fatty acid ratios with 15g of raw walnuts or a portion of wild-caught salmon to stabilize hormonal baselines.`;
  }

  if (calorieDiff > 200) {
    dietRemove = `**REMOVE**: Undisclosed olive oil coatings, dense liquid juices, or commercial dressings that introduce secret energy surpluses.`;
    dietDecrease = `**DECREASE**: Quick insulinogenic carbs (white flour bagels) and swap for slow-burning, high-fiber rolled steel oats.`;
  } else {
    dietRemove = `**REMOVE**: Refined sugary snack bars that prompt mid-day blood glucose spikes and subsequent recovery fatigue.`;
    dietDecrease = `**DECREASE**: Concentrated simple sugars in evening hours to preserve sleep quality and optimize fat digestion.`;
  }

  // Training Modification Engine mapping
  let trainAdd = "";
  let trainRemove = "";
  let trainIncrease = "";
  let trainDecrease = "";

  if (missedMuscles.length > 0) {
    trainAdd = `**ADD**: 3 sets x 8-10 reps of **${missedMuscles[0]} compound movements** (such as barbell lifts or heavy dumbbell presses) to balance overall physical posture.`;
  } else {
    trainAdd = `**ADD**: 3 sets x 12 reps of Romanian Deadlifts or controlled Face Pulls to bulletproof posterior lifelines and shoulder kinematics.`;
  }

  if (weeklyFreq > 5) {
    trainRemove = `**REMOVE**: Third-tier redundant isolation exercises that delay physical joint repair.`;
    trainDecrease = `**DECREASE**: Total sets to focus entirely on heavy progress sets.`;
  } else {
    trainRemove = `**REMOVE**: Redundant single-joint machine reps that add unnecessary fatiguing without high systemic force outputs.`;
    trainDecrease = `**DECREASE**: Junk sets (reps beyond 15 per single muscle group each session) to ensure quality stimulation.`;
  }

  trainIncrease = `**INCREASE**: Primary load intensity by 2.5% to 5.0% on key barbell compounds (such as Squat, Bench, Rows) to trigger muscular overload.`;

  // Core diagnostic insights
  let diagnosticInsight = "";
  if (userGoal.toLowerCase().includes("loss") || userGoal.toLowerCase().includes("cut") || userGoal.toLowerCase().includes("lean")) {
    if (calorieDiff > 150) {
      diagnosticInsight = `Consuming an average of **${averageCalories} kcal** exceeds your premium fat loss target limit of **${userCaloriesTarget} kcal**. This prevents body fat lipid oxidation. Record all snacks and dressings immediately.`;
    } else if (calorieDiff < -400) {
      diagnosticInsight = `An excessive calorie deficit of **${calorieDiff} kcal** was detected. Dropping too far below target rates will trigger metabolic stagnation, compromising structural lean tissue.`;
    } else {
      diagnosticInsight = `Caloric balance is excellently calibrated. Consuming **${averageCalories} kcal** vs your **${userCaloriesTarget} kcal** limit triggers sustainable lipid losses while keeping tissue secure.`;
    }
  } else {
    if (calorieDiff < -150) {
      diagnosticInsight = `Running an energy deficit of **${Math.abs(calorieDiff)} kcal** while aiming for active muscle gain prevents positive energy states required for muscle synthesis. Build a calorie buffer immediately.`;
    } else if (calorieDiff > 400) {
      diagnosticInsight = `Your calorie surplus is too high at **${averageCalories} kcal**. This accumulative surplus accumulates fat deposits rather than skeletal lean mass. Adjust meal sizing down.`;
    } else {
      diagnosticInsight = `Caloric surplus is perfectly maintained. Consuming **${averageCalories} kcal** vs targets is fueling cellular recovery grids nicely.`;
    }
  }

  // Priority Score
  let score = 8;
  let scoreJustification = "";
  if (Math.abs(proteinDiff) > 25 || weeklyFreq === 0) {
    score = 9;
    scoreJustification = "Resolving the current macro deficit and lack of physical load is absolutely critical to avoid muscle catabolism.";
  } else if (Math.abs(calorieDiff) > 350) {
    score = 8;
    scoreJustification = "Caloric regulation targets must be stabilized immediately to correct metabolic rate adaptiveness.";
  } else {
    score = 7;
    scoreJustification = "Fine-tuning progressive load parameters and micronutrient intake to optimize high-performance body composition.";
  }

  // Immediate Action
  let oneImmediateAction = "";
  if (proteinDiff < -10) {
    oneImmediateAction = `Drink a premium whey shake or consume 200g of lean poultry right away to hit your protein threshold for today.`;
  } else if (weeklyFreq === 0) {
    oneImmediateAction = `Formulate three 45-minute calendar time windows for your upcoming workout log routine today.`;
  } else {
    oneImmediateAction = `Weigh and log your next meal precisely down to the gram, including cooking oils, to verify tracking accuracy.`;
  }

  const isDetailedRequest = 
    msgLower.includes("analyze my diet") ||
    msgLower.includes("analyze my workouts") ||
    msgLower.includes("weekly review") ||
    msgLower.includes("why am i stuck") ||
    msgLower.includes("next week plan") ||
    msgLower.includes("detailed analysis") ||
    msgLower.includes("comprehensive report");

  if (!isDetailedRequest) {
    const isBiometricsRequest =
      msgLower.includes("physique") ||
      msgLower.includes("muscle") ||
      msgLower.includes("fat") ||
      msgLower.includes("waist") ||
      msgLower.includes("measurement") ||
      msgLower.includes("biometric") ||
      msgLower.includes("chest") ||
      msgLower.includes("arm") ||
      msgLower.includes("thigh");

    if (isBiometricsRequest) {
      const rawHistory = metrics.history || [];
      if (rawHistory.length < 2) {
        return `Answer:
Insufficient biometric history available to provide trend analysis. Please track at least two entries in the Biometrics section.

Current vs Target:
Weight: ${userWeight} kg vs Goal Weight
Difference: Insufficient history

What To Do:
• Log your first two measurement entries (Weight, Body Fat %, Waist, etc.) to allow muscle vs fat comparisons.
• Take measurements at the same time and in consistent conditions.
• Track your progressive overload workouts to support positive body recomposition.

Data Used:
✓ Active profile weight: ${userWeight} kg
✓ Biometrics database: ${rawHistory.length} entry logged`;
      }

      // Sort history to get the oldest and newest items
      const sortedHist = [...rawHistory].sort((a: any, b: any) => a.date.localeCompare(b.date));
      const firstEntry = sortedHist[0];
      const latestEntry = sortedHist[sortedHist.length - 1];

      const weightChange = latestEntry.weight - firstEntry.weight;
      const fatChange = (latestEntry.bodyFatPercent || 0) - (firstEntry.bodyFatPercent || 0);
      const waistChange = (latestEntry.waist || 0) - (firstEntry.waist || 0);
      const armsChange = (latestEntry.arms || 0) - (firstEntry.arms || 0);
      const thighsChange = (latestEntry.thighs || 0) - (firstEntry.thighs || 0);

      let analysisText = "";
      let focusValue = "";
      let diffLabel = "";

      if (msgLower.includes("waist")) {
        focusValue = `Waist Circumference: ${latestEntry.waist || 0} cm`;
        diffLabel = `Difference: ${waistChange > 0 ? "+" : ""}${waistChange} cm`;
        analysisText = `Your waist circumference shifted from ${firstEntry.waist || 0} cm to ${latestEntry.waist || 0} cm (a change of ${waistChange > 0 ? "+" : ""}${waistChange} cm). `;
        if (waistChange < 0) {
          analysisText += `This proves abdominal fat reductions. Keep maintaining your caloric deficit and workouts!`;
        } else if (waistChange > 0) {
          analysisText += `This slight upward waist trend suggests modest abdominal lipid deposition. Tweak caloric targets or reduce sodium.`;
        } else {
          analysisText += `Your waist circumference is holding completely steady.`;
        }
      } else if (msgLower.includes("muscle") || msgLower.includes("gaining muscle")) {
        focusValue = `Arms: ${latestEntry.arms || 0} cm | Chest: ${latestEntry.chest || 0} cm`;
        diffLabel = `Arms change: ${armsChange > 0 ? "+" : ""}${armsChange} cm`;
        analysisText = `Comparing baseline to latest logs, arms changed by ${armsChange > 0 ? "+" : ""}${armsChange} cm and chest by ${(latestEntry.chest || 0) - (firstEntry.chest || 0) > 0 ? "+" : ""}${(latestEntry.chest || 0) - (firstEntry.chest || 0)} cm. `;
        if (armsChange > 0 || (latestEntry.chest || 0) - (firstEntry.chest || 0) > 0) {
          analysisText += `Sustained muscular expansion is confirmed. Continue prioritizing intense, progress-resistance training!`;
        } else {
          analysisText += `Your muscular proportions are stable. Ensure progressive overload and check that you're hitting ${userProteinTarget}g protein.`;
        }
      } else if (msgLower.includes("fat") || msgLower.includes("losing fat")) {
        focusValue = `Body Fat: ${latestEntry.bodyFatPercent || 0}% | Waist: ${latestEntry.waist || 0} cm`;
        diffLabel = `Fat diff: ${fatChange > 0 ? "+" : ""}${fatChange.toFixed(1)}% | Waist diff: ${waistChange > 0 ? "+" : ""}${waistChange} cm`;
        analysisText = `Your body fat changed from ${firstEntry.bodyFatPercent || 0}% to ${latestEntry.bodyFatPercent || 0}% (${fatChange > 0 ? "+" : ""}${fatChange.toFixed(1)}% change). `;
        if (fatChange < 0 || waistChange < 0) {
          analysisText += `Excellent! Decreases in adipose tissue values show reliable cardiorespiratory and lipid-burning progress.`;
        } else {
          analysisText += `To speed up lipid burning, track calories closely and increase daily cardiovascular steps.`;
        }
      } else {
        focusValue = `Weight: ${latestEntry.weight || 0} kg | Body Fat: ${latestEntry.bodyFatPercent || 0}%`;
        diffLabel = `Weight diff: ${weightChange > 0 ? "+" : ""}${weightChange.toFixed(1)} kg | Fat diff: ${fatChange > 0 ? "+" : ""}${fatChange.toFixed(1)}%`;
        analysisText = `In your last ${sortedHist.length} logs, weight changed by ${weightChange > 0 ? "+" : ""}${weightChange.toFixed(1)} kg, waist changed by ${waistChange > 0 ? "+" : ""}${waistChange} cm and body fat changed by ${fatChange > 0 ? "+" : ""}${fatChange.toFixed(1)}%. `;
        if (fatChange < 0 && armsChange >= 0) {
          analysisText += `Active body recomposition verified: fat is decreasing while athletic muscle density is maintained or upgraded!`;
        } else if (weightChange < 0) {
          analysisText += `Your weight-loss rate is steady. Keep protein high to prevent catabolic tissue breakdown.`;
        } else if (weightChange > 0) {
          analysisText += `Sustained weight increase is logged. Great if you are progressive-overload lifting with high nutrition consistency.`;
        } else {
          analysisText += `Homeostasis rate verified. Your energy is perfectly balanced with metabolic expenditure.`;
        }
      }

      return `Answer:
${analysisText} Great job on taking biometric logs!

Current vs Target:
${focusValue}
${diffLabel}

What To Do:
• Continue logging measurements weekly at identical times.
• ${armsChange > 0 ? "Muscle gains verified: sustain your resistance overload targets." : "Keep daily energy intake near planned values and prioritize recovery."}
• Maximize progressive overload in workouts to secure recomp dynamics.

Data Used:
✓ Biometrics database: ${sortedHist.length} logs
✓ First baseline log (${firstEntry.date})
✓ Latest tracker entry (${latestEntry.date})`;
    }

    let rawAnswer = `To optimize for your ${userGoal} goal, keep your energy intake close to ${userCaloriesTarget} kcal and maximize your tracking consistency.`;
    let currentVsTarget = `Calories:\nTarget: ${userCaloriesTarget} kcal\nActual: ${averageCalories} kcal\nDifference: ${calorieDiff > 0 ? "+" : ""}${calorieDiff} kcal`;
    let recommendations = `• Align your daily intake with ${userCaloriesTarget} kcal.\n• Log all food items meticulously in the diary.\n• Focus on nutrient-rich carbohydrate sources.`;
    let dataUsed = `✓ Profile Goal: ${userGoal}\n✓ Average calories logged: ${averageCalories} kcal`;
    let isFatigueOrHydration = msgLower.includes("fatigue") || msgLower.includes("tired") || msgLower.includes("sleep") || msgLower.includes("water") || msgLower.includes("hydrate");

    if (msgLower.includes("protein")) {
      if (proteinDiff === 0) {
        currentVsTarget = `Your current intake is already aligned with your target.`;
        recommendations = `• Your current intake is already aligned with your target.`;
      } else {
        currentVsTarget = `Protein:\nTarget: ${userProteinTarget}g\nActual: ${averageProtein}g\nDifference: ${proteinDiff > 0 ? "+" : ""}${proteinDiff}g`;
        recommendations = `• ${proteinDiff < 0 ? "Increase daily protein foods to cover the gap." : "Maintain current intake since target is achieved."}\n• Spread protein intake evenly across meals.\n• Log source variations to optimize absorption.`;
      }
      rawAnswer = `Your target protein intake is ${userProteinTarget}g/day. You currently average ${averageProtein}g/day.`;
      dataUsed = `✓ Daily average protein intake: ${averageProtein}g\n✓ Target protein: ${userProteinTarget}g`;
    } else if (msgLower.includes("workout") || msgLower.includes("training") || msgLower.includes("exercise") || msgLower.includes("cardio") || msgLower.includes("lift") || msgLower.includes("frequency")) {
      const freqDiff = weeklyFreq - plannedCount;
      if (freqDiff === 0) {
        currentVsTarget = `Your current intake is already aligned with your target.`;
        recommendations = `• Your current intake is already aligned with your target.`;
      } else {
        currentVsTarget = `Workout Frequency:\nTarget: ${plannedCount} sessions/week\nActual: ${weeklyFreq} sessions/week\nDifference: ${freqDiff > 0 ? "+" : ""}${freqDiff} sessions`;
        recommendations = `• ${freqDiff < 0 ? "Schedule your remaining sessions over the week." : "Keep up the excellent frequency compliance!"}\n• Focus on consistency with planned splits.\n• Prioritize scheduled recovery windows.`;
      }
      rawAnswer = `Ensure you hit your planned workouts to keep progress solid. Completed ${weeklyFreq} active workout(s) this week out of ${plannedCount} planned.`;
      dataUsed = `✓ Weekly Workout frequency: ${weeklyFreq} sessions\n✓ Scheduled target workouts: ${plannedCount}`;
    } else if (msgLower.includes("calories") || msgLower.includes("carbs") || msgLower.includes("fat") || msgLower.includes("diet") || msgLower.includes("food")) {
      if (calorieDiff === 0) {
        currentVsTarget = `Your current intake is already aligned with your target.`;
        recommendations = `• Your current intake is already aligned with your target.`;
      } else {
        currentVsTarget = `Calories:\nTarget: ${userCaloriesTarget} kcal\nActual: ${averageCalories} kcal\nDifference: ${calorieDiff > 0 ? "+" : ""}${calorieDiff} kcal`;
        recommendations = `• ${calorieDiff < 0 ? "Increase calories to support performance." : "Maintain energy deficit matching plan recommendations."}\n• Log all ingredients meticulously.\n• Pre-plan meals to hit nutrition targets.`;
      }
      rawAnswer = `Your calorie guide target is ${userCaloriesTarget} kcal with averages running at ${averageCalories} kcal.`;
      dataUsed = `✓ Calories logged: ${averageCalories} kcal\n✓ Calories target: ${userCaloriesTarget} kcal`;
    } else if (msgLower.includes("weight")) {
      currentVsTarget = `Weight status: ${userWeight} kg vs starting baseline.`;
      recommendations = `• Log weight daily under consistent conditions.\n• Evaluate weight trend line over rolling 14-day intervals.\n• Focus on body composition changes.`;
      dataUsed = `✓ Current Weight: ${userWeight} kg`;
    } else if (isFatigueOrHydration) {
      rawAnswer = `Possible metabolic or physical causes of fatigue include dehydration, poor sleep, or recovery issues.`;
      currentVsTarget = `Weight Status: ${userWeight} kg\nWorkout Streak: ${workouts.workoutStreak || 0} days`;
      recommendations = `• Support recovery with quality rest splits.\n• Sip hydration periodically throughout training.\n• Avoid excessive training intensity.`;
      dataUsed = `✓ Target nutrition parameters, weight status, and workout frequency vectors`;
    }

    let result = `Answer:
${rawAnswer}

Current vs Target:
${currentVsTarget}

Recommendations:
${recommendations}

Data Used:
${dataUsed}`;

    if (isFatigueOrHydration) {
      result += `\n\nMissing Data:
✗ Sleep duration and water intake logs are not currently tracked (Insufficient data available.).`;
    }

    return result;
  }

  // Detailed Analysis Response Format V3
  const summaryLine = `Active tracking is running with a ${nutrition.nutritionStreak ?? 0}-day nutrition streak and a ${workoutStreak}-day workout streak. Overall compliance is ${complianceScore}% for the scheduled workout program on a ${userGoal} goal.`;
  const recommended1 = oneImmediateAction;
  const recommended2 = `Balance daily meals around ${userCaloriesTarget} kcal/day with ${userProteinTarget}g protein.`;
  const recommended3 = `Maintain consistent hydration and track daily sleep duration.`;

  return `Summary:
${summaryLine}

Strengths:
• Workout Consistency: Completed ${weeklyFreq} session(s) over the last 7 days.
• Program Adherence: Structured tracking of ${totalExercisesCount} exercises.

Issues Found:
• Volume Gap: Net caloric balance variance is at ${calorieDiff} kcal vs plan guidelines.
• Recovery Spacing: Average workout duration is estimated at ${avgDuration} minutes.

Recommended Changes:
• ${recommended1}
• ${recommended2}
• ${recommended3}

Priority:
Medium

Data Used:
✓ Profile parameters and weight progression
✓ Nutrition logs averaging ${averageCalories} kcal
✓ Workout logs with ${weeklyFreq} completed sessions`;
}

export default function AICoachSection({
  user,
  workoutPlans = [],
  mealPlans = [],
  workoutLogs = [],
  foodLogs = [],
  streak,
  measurements = [],
  onRefresh
}: AICoachSectionProps) {
  // 1. CHAT PERSISTENCE STATE ENGINE
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem("fittrack_coach_messages_v3");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Error reading coach chat from local storage", e);
    }
    return [
      {
        id: "welcome",
        role: "coach",
        text: `Hello! I'm your AI Fitness Coach. I have parsed your profile parameters, workout logs, and nutrition diary to offer fully customized coaching. \n\nHow can I help you reach your targets today? Use the **Quick Actions Panel** on the left, or ask me any custom question!`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }
    ];
  });

  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Sync messages with local storage
  useEffect(() => {
    localStorage.setItem("fittrack_coach_messages_v3", JSON.stringify(messages));
  }, [messages]);

  // Auto scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // 2. PARSE COMPREHENSIVE CONTEXT VECTOR
  const todayStr = new Date().toISOString().split("T")[0];

  // User Profile
  const age = user.age || 25;
  const gender = user.gender || "Male";
  const height = user.height || 170;
  const weight = user.weight || 70;
  const goal = user.goal || "Weight Maintenance";
  const activityLevel = user.activityLevel || 1.375;

  const profileEngine = calculateBiometrics({
    age,
    gender,
    height,
    weight,
    goal,
    activityLevel
  });

  const bmr = user.bmr || profileEngine.bmr;
  const tdee = user.tdee || profileEngine.tdee;
  const targetCalories = user.targetCalories || profileEngine.targetCalories;
  const targetProtein = user.targetProtein || profileEngine.targetProtein;
  const targetFat = user.targetFat || profileEngine.targetFat;
  const targetCarbs = user.targetCarbs || profileEngine.targetCarbs;

  // Workout Data calculations
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const oneWeekAgoStr = oneWeekAgo.toISOString().split("T")[0];

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split("T")[0];

  const recentWorkouts = workoutLogs.filter(w => w.date && w.date >= oneWeekAgoStr);
  const workoutFrequency = recentWorkouts.length;
  const workoutStreakVal = streak?.workoutStreak ?? 0;
  
  const avgWorkoutCalories = workoutLogs.length > 0 
    ? Math.round(workoutLogs.reduce((acc, curr) => acc + (curr.totalCaloriesBurned || 0), 0) / workoutLogs.length) 
    : 0;

  const last7DaysTraining = recentWorkouts.map(w => ({
    title: w.title,
    date: w.date,
    caloriesBurned: w.totalCaloriesBurned,
    duration: w.totalDuration,
    exercisesCount: w.exercises?.length || 0
  }));

  // Nutrition Data calculations
  const todayFoodLogs = foodLogs.filter(log => log.date === todayStr);
  const todayCalories = todayFoodLogs.reduce((acc, curr) => acc + (curr.totalCalories || 0), 0);
  const todayProtein = todayFoodLogs.reduce((acc, curr) => acc + (curr.totalProtein || 0), 0);
  const todayCarbs = todayFoodLogs.reduce((acc, curr) => acc + (curr.totalCarbs || 0), 0);
  const todayFat = todayFoodLogs.reduce((acc, curr) => acc + (curr.totalFat || 0), 0);

  const recentFoodLogs = foodLogs.filter(log => log.date && log.date >= oneWeekAgoStr);
  const loggedDaysOfFood = Array.from(new Set(recentFoodLogs.map(log => log.date)));
  const numDaysLogged = Math.max(1, loggedDaysOfFood.length);

  const weeklySumCalories = recentFoodLogs.reduce((acc, curr) => acc + (curr.totalCalories || 0), 0);
  const weeklySumProtein = recentFoodLogs.reduce((acc, curr) => acc + (curr.totalProtein || 0), 0);
  const weeklySumCarbs = recentFoodLogs.reduce((acc, curr) => acc + (curr.totalCarbs || 0), 0);
  const weeklySumFat = recentFoodLogs.reduce((acc, curr) => acc + (curr.totalFat || 0), 0);

  const weeklyAverageCalories = Math.round(weeklySumCalories / numDaysLogged);
  const weeklyAverageProtein = Math.round((weeklySumProtein / numDaysLogged) * 10) / 10;
  const weeklyAverageCarbs = Math.round((weeklySumCarbs / numDaysLogged) * 10) / 10;
  const weeklyAverageFat = Math.round((weeklySumFat / numDaysLogged) * 10) / 10;

  const nutritionStreakVal = streak?.nutritionStreak ?? 0;

  // Body Metrics & Waist
  const sortedMeasures = [...(measurements || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const latestWeight = sortedMeasures[0]?.weight ?? weight; 
  const previousWeight = sortedMeasures[1]?.weight ?? undefined;
  
  let weightTrend = "Stable (No trend recorded yet)";
  if (previousWeight !== undefined) {
    if (latestWeight < previousWeight) {
      weightTrend = `Decreasing (-${(previousWeight - latestWeight).toFixed(1)} kg over past entries)`;
    } else if (latestWeight > previousWeight) {
      weightTrend = `Increasing (+${(latestWeight - previousWeight).toFixed(1)} kg over past entries)`;
    } else {
      weightTrend = "Stable (0.0 kg variation)";
    }
  }

  // Scan current text context for Phase 6 dynamic injury or equipment restrictions
  const scanRestrictions = (currentMessage: string = "") => {
    const activeRestrictions: string[] = [];
    const textToScan = (
      currentMessage + " " + 
      messages.slice(-10).map(m => m.text).join(" ")
    ).toLowerCase();

    if (textToScan.includes("shoulder pain") || textToScan.includes("shoulder injury") || textToScan.includes("shoulders hurt")) {
      activeRestrictions.push("Injury detected: Shoulder Pain/Injury. Exercise modifications required (avoid heavy overhead presses/shoulder loading).");
    }
    if (textToScan.includes("knee pain") || textToScan.includes("knee injury") || textToScan.includes("knees hurt")) {
      activeRestrictions.push("Injury detected: Knee Pain/Injury. High-impact lower body exercises restricted.");
    }
    if (textToScan.includes("elbow pain") || textToScan.includes("elbow injury") || textToScan.includes("elbows hurt")) {
      activeRestrictions.push("Injury detected: Elbow Pain/Injury. Extreme pressing or extension motions restricted.");
    }
    if (textToScan.includes("lower back pain") || textToScan.includes("back pain") || textToScan.includes("back injury") || textToScan.includes("spinal")) {
      activeRestrictions.push("Injury detected: Lower Back Pain. Spinal loading (heavy squats/deadlifts) strictly restricted.");
    }

    if (textToScan.includes("home gym") || textToScan.includes("no gym") || textToScan.includes("at home") || textToScan.includes("home workout")) {
      activeRestrictions.push("Equipment restriction: Home Gym / Space limitation. No heavy commercial machines.");
    }
    if (textToScan.includes("dumbbells only") || textToScan.includes("dumbbell only") || textToScan.includes("only dumbbells")) {
      activeRestrictions.push("Equipment restriction: Dumbbells Only. Exercises must be performable with dumbbell sets.");
    }
    if (textToScan.includes("resistance bands") || textToScan.includes("band only") || textToScan.includes("bands only")) {
      activeRestrictions.push("Equipment restriction: Resistance Bands Only. Focus on cable-like and band exercises.");
    }

    if (textToScan.includes("vegetarian") || textToScan.includes("veggie")) {
      activeRestrictions.push("Dietary restriction: Vegetarian. Meal planning must exclude poultry, meat, and seafood.");
    }
    if (textToScan.includes("vegan") || textToScan.includes("plant-based")) {
      activeRestrictions.push("Dietary restriction: Vegan. Meal planning must exclude all animal products (dairy, eggs, meat).");
    }
    if (textToScan.includes("lactose")) {
      activeRestrictions.push("Dietary restriction: Lactose Intolerant. Dairy products must be restricted or lactose-free.");
    }
    return activeRestrictions;
  };

  // Compile full dynamic context with dual-support (backward compatible keys for fallback generation + upgrade package)
  const getCompiledContext = (currentMessage: string = "") => {
    // 1. Calculations for Advanced Workouts Metric summarizes
    const recent30DayWorkouts = workoutLogs.filter(w => w.date && w.date >= thirtyDaysAgoStr);
    const recent7DayWorkouts = workoutLogs.filter(w => w.date && w.date >= oneWeekAgoStr);

    const workoutCount7Days = recent7DayWorkouts.length;
    const workoutCount30Days = recent30DayWorkouts.length;

    const sortedWorkoutLogsByDate = [...workoutLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const lastWorkoutDate = sortedWorkoutLogsByDate[0]?.date || "None logged yet";

    const muscleGroups = new Set<string>();
    recent30DayWorkouts.forEach(w => {
      w.exercises?.forEach(ex => {
        const nameLower = ex.name.toLowerCase();
        if (nameLower.includes("chest") || nameLower.includes("bench") || nameLower.includes("pushup") || nameLower.includes("fly")) muscleGroups.add("Chest");
        if (nameLower.includes("back") || nameLower.includes("row") || nameLower.includes("pullup") || nameLower.includes("lats") || nameLower.includes("deadlift")) muscleGroups.add("Back");
        if (nameLower.includes("shoulder") || nameLower.includes("press") || nameLower.includes("lateral") || nameLower.includes("delt")) muscleGroups.add("Shoulders");
        if (nameLower.includes("bicep") || nameLower.includes("curl") || nameLower.includes("arm")) muscleGroups.add("Biceps");
        if (nameLower.includes("tricep") || nameLower.includes("extension") || nameLower.includes("dip")) muscleGroups.add("Triceps");
        if (nameLower.includes("leg") || nameLower.includes("squat") || nameLower.includes("quad") || nameLower.includes("hamstring") || nameLower.includes("lunge") || nameLower.includes("calf") || nameLower.includes("glute")) muscleGroups.add("Legs");
        if (nameLower.includes("core") || nameLower.includes("ab") || nameLower.includes("plank") || nameLower.includes("crunch")) muscleGroups.add("Core");
      });
      const titleLower = w.title.toLowerCase();
      if (titleLower.includes("chest")) muscleGroups.add("Chest");
      if (titleLower.includes("back")) muscleGroups.add("Back");
      if (titleLower.includes("shoulder") || titleLower.includes("push")) muscleGroups.add("Shoulders");
      if (titleLower.includes("arm") || titleLower.includes("bicep") || titleLower.includes("tricep")) muscleGroups.add("Arms");
      if (titleLower.includes("leg") || titleLower.includes("squat") || titleLower.includes("quad")) muscleGroups.add("Legs");
      if (titleLower.includes("core") || titleLower.includes("abs") || titleLower.includes("crunch")) muscleGroups.add("Core");
    });
    const muscleGroupsTrained = Array.from(muscleGroups);

    const recent10Workouts = workoutLogs.slice(-10);
    const avgWorkoutDuration = recent10Workouts.length > 0
      ? Math.round(recent10Workouts.reduce((acc, curr) => acc + (curr.totalDuration || 0), 0) / recent10Workouts.length)
      : 0;

    const targetWeeklyFrequency = workoutPlans[0]?.days?.length || 3;
    const completedSessions7Days = workoutCount7Days;
    const complianceRatePercent = targetWeeklyFrequency > 0 ? Math.min(100, Math.round((completedSessions7Days / targetWeeklyFrequency) * 100)) : 0;

    // 2. Calculations for Extended 30 days nutrition
    const recent30DayFoodLogs = foodLogs.filter(log => log.date && log.date >= thirtyDaysAgoStr);
    const loggedDaysOfFood30 = Array.from(new Set(recent30DayFoodLogs.map(log => log.date)));
    const numDaysLogged30 = Math.max(1, loggedDaysOfFood30.length);

    const sumCal30 = recent30DayFoodLogs.reduce((acc, curr) => acc + (curr.totalCalories || 0), 0);
    const sumPro30 = recent30DayFoodLogs.reduce((acc, curr) => acc + (curr.totalProtein || 0), 0);
    const sumCarb30 = recent30DayFoodLogs.reduce((acc, curr) => acc + (curr.totalCarbs || 0), 0);
    const sumFat30 = recent30DayFoodLogs.reduce((acc, curr) => acc + (curr.totalFat || 0), 0);

    const avgCal30 = Math.round(sumCal30 / numDaysLogged30);
    const avgPro30 = Math.round((sumPro30 / numDaysLogged30) * 10) / 10;
    const avgCarb30 = Math.round((sumCarb30 / numDaysLogged30) * 10) / 10;
    const avgFat30 = Math.round((sumFat30 / numDaysLogged30) * 10) / 10;

    const dailyNutritionAdherence = targetCalories > 0 ? Math.min(200, Math.round((todayCalories / targetCalories) * 100)) : 0;

    // 3. Body waist, recomposition indices
    const latestWaist = sortedMeasures[0]?.waist ?? 0;
    const previousWaist = sortedMeasures[1]?.waist ?? undefined;
    const waistChange = previousWaist !== undefined && latestWaist > 0 ? Number((latestWaist - previousWaist).toFixed(1)) : 0;
    const weightChange = previousWeight !== undefined ? Number((latestWeight - previousWeight).toFixed(1)) : 0;

    const heightMeters = height / 100;
    const currentBMI = heightMeters > 0 ? Number((latestWeight / (heightMeters * heightMeters)).toFixed(1)) : 0;

    let bodyRecompositionScore = 60; // base standard score
    if (goal.toLowerCase().includes("lose") || goal.toLowerCase().includes("fat")) {
      if (weightChange < 0) bodyRecompositionScore += 15;
      if (waistChange < 0) bodyRecompositionScore += 15;
    } else if (goal.toLowerCase().includes("gain") || goal.toLowerCase().includes("muscle")) {
      if (weightChange > 0) bodyRecompositionScore += 15;
      if (waistChange <= 0 && latestWaist > 0) bodyRecompositionScore += 10;
    }
    bodyRecompositionScore += Math.round(complianceRatePercent * 0.2); // compliance rewards
    if (todayCalories > 0 && Math.abs(todayCalories - targetCalories) < 200) {
      bodyRecompositionScore += 10;
    }
    bodyRecompositionScore = Math.max(10, Math.min(100, bodyRecompositionScore));

    const legacyUserProfile = {
      age,
      gender,
      height,
      weight,
      goal,
      activityLevel,
      bmr,
      tdee,
      targetCalories,
      proteinTarget: targetProtein,
      carbTarget: targetCarbs,
      fatTarget: targetFat
    };

    const legacyWorkoutData = {
      plannedWorkouts: workoutPlans.map(p => ({ name: p.name, goal: p.goal, daysCount: p.days?.length || 0 })),
      completedWorkouts: workoutLogs.slice(-10).map(w => ({ title: w.title, date: w.date, totalCaloriesBurned: w.totalCaloriesBurned })),
      weeklyWorkoutFrequency: workoutFrequency,
      workoutStreak: workoutStreakVal,
      averageWorkoutCalories: avgWorkoutCalories,
      last7DaysTrainingHistory: last7DaysTraining
    };

    const legacyNutritionData = {
      todayCalories,
      todayProtein,
      todayCarbs,
      todayFat,
      weeklyAverageIntake: {
        daysObserved: numDaysLogged,
        averageCalories: weeklyAverageCalories,
        averageProtein: weeklyAverageProtein,
        averageCarbs: weeklyAverageCarbs,
        averageFat: weeklyAverageFat
      },
      nutritionStreak: nutritionStreakVal
    };

    const legacyBodyMetrics = {
      latestWeight,
      previousWeight,
      weightTrend,
      history: measurements || []
    };

    // The Upgraded Context Package V2 fields
    const recentConversation = messages.slice(-10).map(m => ({ role: m.role, text: m.text }));
    const profileContext = {
      age,
      gender,
      height,
      weight,
      goal,
      activityLevel,
      bmr,
      tdee,
      targetCalories,
      targetProtein,
      targetCarbs,
      targetFat
    };

    const workoutContext = {
      plannedWorkouts: {
        activeSplit: workoutPlans[0]?.name || "None active",
        scheduledSessionsDescription: workoutPlans[0]?.days?.map(d => d.dayName).join(", ") || "No scheduled days defined",
        targetWeeklyFrequency
      },
      performedWorkouts: {
        lastWorkoutDate,
        last7DayCount: workoutCount7Days,
        last30DayCount: workoutCount30Days,
        muscleGroupsTrained,
        averageDurationMinutes: avgWorkoutDuration,
        averageCaloriesBurned: avgWorkoutCalories
      },
      complianceSummary: {
        plannedSessions: targetWeeklyFrequency,
        completedSessions: completedSessions7Days,
        complianceRatePercent
      }
    };

    const nutritionContext = {
      todayIntake: {
        calories: todayCalories,
        protein: todayProtein,
        carbs: todayCarbs,
        fat: todayFat
      },
      last7DayAverage: {
        calories: weeklyAverageCalories,
        protein: weeklyAverageProtein,
        carbs: weeklyAverageCarbs,
        fat: weeklyAverageFat
      },
      last30DayAverage: {
        calories: avgCal30,
        protein: avgPro30,
        carbs: avgCarb30,
        fat: avgFat30
      },
      targets: {
        calories: targetCalories,
        protein: targetProtein,
        carbs: targetCarbs,
        fat: targetFat
      },
      dailyAdherencePercent: dailyNutritionAdherence
    };

    const biometricsContext = {
      latestWeight,
      previousWeight: previousWeight ?? latestWeight,
      weightChange,
      latestWaist: latestWaist > 0 ? `${latestWaist} cm` : "Not logged",
      previousWaist: previousWaist !== undefined && previousWaist > 0 ? `${previousWaist} cm` : "Not logged",
      waistChange: latestWaist > 0 && previousWaist !== undefined && previousWaist > 0 ? `${waistChange} cm` : "No change",
      currentBMI,
      bodyRecompositionScore
    };

    const activeRestrictions = scanRestrictions(currentMessage);

    const plannedWorkoutContext = {
      activePrograms: workoutPlans.map(p => {
        const daysMapped = (p.richDays && p.richDays.length > 0)
          ? p.richDays.map(rd => ({
              dayName: rd.title || `Day ${rd.day}`,
              exercises: rd.exercises?.map(ex => ({
                name: ex.name,
                sets: ex.sets || 3,
                reps: String(ex.reps || "8-12"),
                targetDurationMinutes: Math.round((rd.estimatedDuration || 45) / (rd.exercises.length || 1))
              })) || []
            }))
          : p.days?.map(d => ({
              dayName: d.dayName,
              exercises: d.exercises?.map(ex => {
                let sets = 3;
                let reps = "8-12";
                const recLower = (ex.recommendation || "").toLowerCase();
                const setsMatch = recLower.match(/(\d+)\s*x\s*(\d+|\d+-\d+)/) || recLower.match(/(\d+)\s*sets\s*of\s*(\d+|\d+-\d+)/);
                if (setsMatch) {
                  sets = parseInt(setsMatch[1], 10);
                  reps = setsMatch[2];
                }
                return {
                  name: ex.name,
                  sets,
                  reps,
                  targetDurationMinutes: Math.round(45 / (d.exercises.length || 1))
                };
              }) || []
            })) || [];

        return {
          workoutName: p.name,
          goal: p.goal,
          days: daysMapped
        };
      })
    };

    return {
      // Legacy backwards-compatibility
      userProfile: legacyUserProfile,
      workoutData: legacyWorkoutData,
      nutritionData: legacyNutritionData,
      bodyMetrics: legacyBodyMetrics,

      // New Upgraded Package V2 Keys
      recentConversation,
      profileContext,
      workoutContext,
      nutritionContext,
      biometricsContext,
      activeRestrictions,
      plannedWorkoutContext
    };
  };

  // 3. SEND MESSAGE HANDLER (WITH INLINE PROGRAMMATIC FALLBACK PROTECTION)
  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    setErrorText(null);
    setIsLoading(true);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage("");

    const currentContext = getCompiledContext(textToSend);

    try {
      // Query the API Bridge endpoint
      const res = await api.chatWithFitnessCoach({
        message: textToSend,
        history: messages.slice(-10).map(m => ({ role: m.role, text: m.text })),
        context: currentContext
      });

      // Guard checking if the server returned an offline fallback text indicator or error text
      if (!res?.response || res.response.includes("[OFFLINE FALLBACK") || res.response.includes("[Coaching Assistant Unavailable]")) {
        console.warn("[COACH SERVICE] Server returned offline marker. Activating premium client-side procedural fallback analysis.");
        const fallbackText = generateProceduralCoachResponse(textToSend, currentContext);
        setMessages(prev => [...prev, {
          id: `msg-fallback-${Date.now()}`,
          role: "coach",
          text: fallbackText,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: `msg-${Date.now() + 1}`,
          role: "coach",
          text: res.response,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }]);
      }
    } catch (err: any) {
      console.warn("API request failed. Responding with customized human-grade coaching fallback.", err);
      // Construct a highly descriptive useful response manually using real FitTrack metrics
      const fallbackText = generateProceduralCoachResponse(textToSend, currentContext);
      setMessages(prev => [...prev, {
        id: `msg-fallback-${Date.now()}`,
        role: "coach",
        text: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Quick Action Button Handlers
  const handleQuickAction = (actionKey: string) => {
    let actionPrompt = "";
    switch (actionKey) {
      case "diet":
        actionPrompt = "Analyze my nutrition diary and compare it against my calorie and macro targets. Identify the biggest nutrition improvement opportunity.";
        break;
      case "workouts":
        actionPrompt = "Analyze my recent workouts, volume, consistency, and exercise balance. Suggest improvements.";
        break;
      case "stuck":
        actionPrompt = "Based on my profile, nutrition, and workout history, identify the most likely reason my progress is stalled.";
        break;
      case "review":
        actionPrompt = "Generate a detailed weekly performance review using my workouts, nutrition adherence, and activity trends.";
        break;
      case "nextWeek":
        actionPrompt = "Create an actionable next-week roadmap based on my goal and recent performance.";
        break;
      default:
        return;
    }
    handleSendMessage(actionPrompt);
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setInputMessage(msg.text);
    setEditingMessageId(msg.id);
  };

  const handleCancelEdit = () => {
    setInputMessage("");
    setEditingMessageId(null);
  };

  const handleSaveAndResend = async (msgId: string, newText: string) => {
    const userMsgIndex = messages.findIndex(m => m.id === msgId);
    if (userMsgIndex === -1) return;

    setErrorText(null);
    setIsLoading(true);
    setEditingMessageId(null);
    setInputMessage("");

    // 1. Update user message text
    const updatedMessages = [...messages];
    updatedMessages[userMsgIndex] = {
      ...updatedMessages[userMsgIndex],
      text: newText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    // 2. Identify and overwrite subsequent Coach message
    let coachMsgIndex = userMsgIndex + 1;
    let hasCoachMsg = coachMsgIndex < updatedMessages.length && updatedMessages[coachMsgIndex].role === "coach";

    // Set a loading indicator or initial empty text for the coach response
    const pendingCoachId = hasCoachMsg ? updatedMessages[coachMsgIndex].id : `msg-${Date.now() + 1}`;
    const pendingCoachMsg: ChatMessage = {
      id: pendingCoachId,
      role: "coach",
      text: "Analyzing edited query and updating plan...",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    if (hasCoachMsg) {
      updatedMessages[coachMsgIndex] = pendingCoachMsg;
    } else {
      updatedMessages.splice(coachMsgIndex, 0, pendingCoachMsg);
    }

    // Slice any remaining trailing messages if it's a re-submission
    // Or we can just keep them, but let's replace the coach response as requested.
    setMessages(updatedMessages);

    // Get chat history up to the edited user message
    const historySlice = updatedMessages.slice(0, userMsgIndex).map(m => ({ role: m.role, text: m.text }));
    const currentContext = getCompiledContext(newText);

    try {
      const res = await api.chatWithFitnessCoach({
        message: newText,
        history: historySlice,
        context: currentContext
      });

      let finalResponse = "";
      if (!res?.response || res.response.includes("[OFFLINE FALLBACK") || res.response.includes("[Coaching Assistant Unavailable]")) {
        console.warn("[COACH SERVICE] Edit fallback triggered.");
        finalResponse = generateProceduralCoachResponse(newText, currentContext);
      } else {
        finalResponse = res.response;
      }

      setMessages(prev => {
        const next = [...prev];
        const idx = next.findIndex(m => m.id === pendingCoachId);
        if (idx !== -1) {
          next[idx] = {
            ...next[idx],
            text: finalResponse,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          };
        }
        return next;
      });

    } catch (err) {
      console.warn("Edit fallback on API error triggered.", err);
      const finalResponse = generateProceduralCoachResponse(newText, currentContext);
      setMessages(prev => {
        const next = [...prev];
        const idx = next.findIndex(m => m.id === pendingCoachId);
        if (idx !== -1) {
          next[idx] = {
            ...next[idx],
            text: finalResponse,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          };
        }
        return next;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerateResponse = async (coachMsgId: string) => {
    const coachMsgIndex = messages.findIndex(m => m.id === coachMsgId);
    if (coachMsgIndex === -1 || messages[coachMsgIndex].role !== "coach") return;

    // Find corresponding user prompt immediately preceding this coach message
    let userMsgIndex = coachMsgIndex - 1;
    while (userMsgIndex >= 0 && messages[userMsgIndex].role !== "user") {
      userMsgIndex--;
    }
    if (userMsgIndex < 0) return;

    const userPrompt = messages[userMsgIndex].text;

    setErrorText(null);
    setIsLoading(true);

    // Set temporary pending message
    setMessages(prev => {
      const next = [...prev];
      if (next[coachMsgIndex]) {
        next[coachMsgIndex] = {
          ...next[coachMsgIndex],
          text: "Regenerating coach analysis...",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
      }
      return next;
    });

    const historySlice = messages.slice(0, userMsgIndex).map(m => ({ role: m.role, text: m.text }));
    const currentContext = getCompiledContext(userPrompt);

    try {
      const res = await api.chatWithFitnessCoach({
        message: userPrompt,
        history: historySlice,
        context: currentContext
      });

      let finalResponse = "";
      if (!res?.response || res.response.includes("[OFFLINE FALLBACK") || res.response.includes("[Coaching Assistant Unavailable]")) {
        console.warn("[COACH SERVICE] Regeneration fallback triggered.");
        finalResponse = generateProceduralCoachResponse(userPrompt, currentContext);
      } else {
        finalResponse = res.response;
      }

      setMessages(prev => {
        const next = [...prev];
        if (next[coachMsgIndex]) {
          next[coachMsgIndex] = {
            ...next[coachMsgIndex],
            text: finalResponse,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          };
        }
        return next;
      });

    } catch (err) {
      console.warn("Regeneration fallback on API error triggered.", err);
      const finalResponse = generateProceduralCoachResponse(userPrompt, currentContext);
      setMessages(prev => {
        const next = [...prev];
        if (next[coachMsgIndex]) {
          next[coachMsgIndex] = {
            ...next[coachMsgIndex],
            text: finalResponse,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          };
        }
        return next;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyResponse = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Response copied successfully.");
    } catch (err) {
      console.error("Failed to copy response to clipboard", err);
      // Fallback copy
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        showToast("Response copied successfully.");
      } catch (copyErr) {
        console.error("Fallback copy failed", copyErr);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleClearConversation = () => {
    console.log("AI Coach Clear Triggered");

    // Remove chat history keys from storage
    localStorage.removeItem("fittrack_coach_messages_v3");
    localStorage.removeItem("fittrack_coach_messages_v2");
    localStorage.removeItem("fittrack_coach_messages");
    sessionStorage.removeItem("fittrack_coach_messages_v3");
    sessionStorage.removeItem("fittrack_coach_messages_v2");
    sessionStorage.removeItem("fittrack_coach_messages");
    console.log("AI Coach Storage Cleared");

    const defaultState: ChatMessage[] = [
      {
        id: "welcome",
        role: "coach",
        text: `Hello! I'm your AI Fitness Coach. I have parsed your profile parameters, workout logs, and nutrition diary to offer fully customized coaching. \n\nHow can I help you reach your targets today? Use the **Quick Actions Panel** on the left, or ask me any custom question!`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }
    ];

    setMessages(defaultState);
    setIsLoading(false);
    setErrorText(null);
    console.log("AI Coach State Reset");
  };

  return (
    <div id="ai-fitness-coach-root" className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* LEFT SIDE: QUICK ACTIONS PANEL */}
      <div className="lg:col-span-1 flex flex-col gap-5 font-sans">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-805 pb-3">
            <div className="p-1.5 bg-violet-500/10 text-violet-400 rounded-lg">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Coach Assistant</h3>
              <p className="text-[10px] text-slate-500 font-mono">High Context Vector Active</p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => handleQuickAction("diet")}
              className="w-full flex items-center gap-2.5 text-left bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 text-xs text-slate-300 py-3 px-3.5 rounded-lg transition-all duration-200 cursor-pointer group"
            >
              <Apple className="w-4 h-4 text-emerald-405 group-hover:scale-110 transition shrink-0" />
              <div className="flex-1">
                <div className="font-bold text-slate-200">Analyze My Diet</div>
                <div className="text-[9px] text-slate-500 font-mono">Macro gaps & calorie precision</div>
              </div>
            </button>

            <button
              onClick={() => handleQuickAction("workouts")}
              className="w-full flex items-center gap-2.5 text-left bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 text-xs text-slate-300 py-3 px-3.5 rounded-lg transition-all duration-200 cursor-pointer group"
            >
              <Dumbbell className="w-4 h-4 text-teal-405 group-hover:scale-110 transition shrink-0" />
              <div className="flex-1">
                <div className="font-bold text-slate-200">Analyze My Workouts</div>
                <div className="text-[9px] text-slate-500 font-mono">Consistency & program volume</div>
              </div>
            </button>

            <button
              onClick={() => handleQuickAction("stuck")}
              className="w-full flex items-center gap-2.5 text-left bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 text-xs text-slate-300 py-3 px-3.5 rounded-lg transition-all duration-200 cursor-pointer group"
            >
              <AlertCircle className="w-4 h-4 text-amber-405 group-hover:scale-110 transition shrink-0" />
              <div className="flex-1">
                <div className="font-bold text-slate-200">Why Am I Stuck?</div>
                <div className="text-[9px] text-slate-500 font-mono font-sans-semibold">Diagnose stalls & logs</div>
              </div>
            </button>

            <button
              onClick={() => handleQuickAction("review")}
              className="w-full flex items-center gap-2.5 text-left bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 text-xs text-slate-300 py-3 px-3.5 rounded-lg transition-all duration-200 cursor-pointer group"
            >
              <RefreshCw className="w-4 h-4 text-violet-405 group-hover:rotate-180 transition duration-500 shrink-0" />
              <div className="flex-1">
                <div className="font-bold text-slate-200">Weekly Review</div>
                <div className="text-[9px] text-slate-500 font-mono">Full weekly performance audit</div>
              </div>
            </button>

            <button
              onClick={() => handleQuickAction("nextWeek")}
              className="w-full flex items-center gap-2.5 text-left bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 text-xs text-slate-300 py-3 px-3.5 rounded-lg transition-all duration-200 cursor-pointer group"
            >
              <Zap className="w-4 h-4 text-rose-405 group-hover:scale-110 transition shrink-0" />
              <div className="flex-1">
                <div className="font-bold text-slate-200">Next Week Plan</div>
                <div className="text-[9px] text-slate-500 font-mono">Create an actionable priority map</div>
              </div>
            </button>
          </div>
        </div>

        {/* METRICS PREVIEW HUD */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3.5 hidden lg:block">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-805 pb-2 font-mono">
            Full Live Coach Context Vector
          </div>
          <div className="space-y-2.5 font-mono text-[11px] text-slate-400">
            <div className="flex justify-between">
              <span className="text-slate-500">Latest Weight:</span>
              <span className="text-teal-400 font-bold">{latestWeight} kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Weight Trend:</span>
              <span className="text-slate-200 text-[10px] text-right truncate max-w-[130px]" title={weightTrend}>{weightTrend}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Calorie Target:</span>
              <span className="text-slate-200">{targetCalories} kcal</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Today Intake:</span>
              <span className="text-emerald-400 font-semibold">{todayCalories} kcal</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Weekly Average:</span>
              <span className="text-slate-200">{weeklyAverageCalories} kcal</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Workout Freq:</span>
              <span className="text-slate-200">{workoutFrequency} session(s)/wk</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Workout Streak:</span>
              <span className="text-violet-400 font-bold">{workoutStreakVal} days</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Nutrition Streak:</span>
              <span className="text-emerald-400 font-bold">{nutritionStreakVal} days</span>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: CHAT INTERFACE PANEL */}
      <div className="lg:col-span-3 flex flex-col bg-slate-900 border border-slate-800 rounded-xl shadow-sm h-[560px] relative overflow-hidden">
        {/* CHAT HEADER */}
        <div className="flex justify-between items-center bg-slate-950 px-5 py-4 border-b border-slate-800 font-sans">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-pulse" />
            <h4 className="text-sm font-bold text-white tracking-wide">Coach Chat Session</h4>
          </div>
          <button
            onClick={handleClearConversation}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-400 hover:text-rose-300 transition bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 rounded-lg cursor-pointer"
            title="Reset storage & history"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Conversation
          </button>
        </div>

        {/* TOAST SUCCESS ALERT */}
        {toastMessage && (
          <div className="absolute top-16 left-1/2 transform -translate-x-1/2 bg-teal-900/90 backdrop-blur-sm border border-teal-500 text-teal-100 text-xs py-2 px-4 rounded-xl shadow-lg z-50 flex items-center gap-1.5 transition-all duration-300 animate-none">
            <Check className="w-3.5 h-3.5 text-teal-300" /> {toastMessage}
          </div>
        )}

        {/* CHAT SCROLL ZONE */}
        <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5 font-sans text-sm">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[85%] relative group ${msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
            >
              {/* Avatar Icon */}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                msg.role === "user" ? "bg-teal-500/15 border-teal-500/20 text-teal-400" : "bg-violet-500/15 border-violet-500/20 text-violet-400"
              }`}>
                {msg.role === "user" ? <User className="w-4 h-4" /> : <BrainCircuit className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div className="space-y-1 relative">
                <div className={`px-4 py-3 rounded-2xl ${
                  msg.role === "user"
                    ? "bg-teal-950/40 border border-teal-900 text-teal-100 rounded-tr-none"
                    : "bg-slate-950/80 border border-slate-850 text-slate-200 rounded-tl-none"
                }`}>
                  <p className="whitespace-pre-wrap leading-relaxed select-text text-xs md:text-sm">{msg.text}</p>
                </div>

                <div className={`flex items-center gap-2 mt-1 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <span className="text-[9px] text-slate-500 font-mono">
                    {msg.timestamp}
                  </span>

                  {/* Actions Bar (hover on desktop, always visible on mobile) */}
                  <div className="flex items-center gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                    {msg.role === "user" && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(msg)}
                        className="p-1 text-slate-400 hover:text-teal-400 transition bg-slate-950/60 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 rounded-md cursor-pointer"
                        title="Edit message"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                    {msg.role === "coach" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCopyResponse(msg.text)}
                          className="p-1 text-slate-400 hover:text-violet-400 transition bg-slate-950/60 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 rounded-md cursor-pointer"
                          title="Copy response"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {msg.id !== "welcome" && (
                          <button
                            type="button"
                            onClick={() => handleRegenerateResponse(msg.id)}
                            className="p-1 text-slate-400 hover:text-violet-400 transition bg-slate-950/60 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 rounded-md cursor-pointer"
                            title="Regenerate response"
                          >
                            <RotateCw className="w-3 h-3" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* AI THINKING WRAPPER */}
          {isLoading && (
            <div className="flex gap-3 max-w-[85%] mr-auto">
              <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-500/20 text-violet-400 flex items-center justify-center animate-pulse">
                <BrainCircuit className="w-4 h-4 animate-spin duration-3000" />
              </div>
              <div className="space-y-1">
                <div className="bg-slate-950/40 border border-slate-900 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-2">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce delay-100" />
                    <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce delay-200" />
                    <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce delay-300" />
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono italic">Injecting telemetry & generating plan...</span>
                </div>
              </div>
            </div>
          )}

          {/* ERROR STATUS DIALOG */}
          {errorText && (
            <div className="bg-red-950/40 border border-red-900/60 text-red-200 rounded-xl p-3.5 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <div className="flex-1">
                <span className="font-bold">Chat Error:</span> {errorText}
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* INPUT DISPATCH CONTROLS */}
        <form
          onSubmit={e => {
            e.preventDefault();
            if (editingMessageId) {
              handleSaveAndResend(editingMessageId, inputMessage);
            } else {
              handleSendMessage(inputMessage);
            }
          }}
          className="bg-slate-950 px-4 py-3 border-t border-slate-800 flex gap-2 items-center"
        >
          {editingMessageId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-xl transition cursor-pointer flex items-center justify-center"
              title="Cancel Edit"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <input
            type="text"
            value={inputMessage}
            onChange={e => setInputMessage(e.target.value)}
            disabled={isLoading}
            placeholder={editingMessageId ? "Edit your query and click Save & Resend..." : isLoading ? "Analyzing telemetry context vectors..." : "Type your query (e.g. 'How much protein should I eat today?')..."}
            className="flex-1 bg-slate-900 text-xs md:text-sm border border-slate-800 rounded-xl px-4 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500 disabled:opacity-50 transition"
          />

          <button
            type="submit"
            disabled={isLoading || !inputMessage.trim()}
            className={`flex items-center gap-1.5 font-bold transition duration-200 shrink-0 px-3.5 py-2.5 rounded-xl disabled:opacity-45 cursor-pointer text-xs md:text-sm text-white ${
              editingMessageId 
                ? "bg-teal-600 hover:bg-teal-500" 
                : "bg-violet-600 hover:bg-violet-500 focus:brightness-110"
            }`}
          >
            {editingMessageId ? (
              <>
                <Check className="w-4 h-4" /> Save & Resend
              </>
            ) : (
              <>
                <Send className="w-4 h-4" /> Send
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

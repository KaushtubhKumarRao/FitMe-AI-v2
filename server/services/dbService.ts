// import mongoose from "mongoose";
// import fs from "fs";
// import path from "path";
// import { User } from "../models/User";
// import { Workout } from "../models/Workout";
// import { WorkoutPlan } from "../models/WorkoutPlan";
// import { FoodLog } from "../models/FoodLog";
// import { MealPlan } from "../models/MealPlan";
// import { ProgressPhoto } from "../models/ProgressPhoto";
// import { BodyMeasurement } from "../models/BodyMeasurement";
// import { Streak } from "../models/Streak";

// const DATA_STORE_PATH = path.join(process.cwd(), "data_store.json");

// // Cast models inside service to bypass Mongoose/TypeScript query mismatch warnings
// const UserModel = User as any;
// const WorkoutModel = Workout as any;
// const WorkoutPlanModel = WorkoutPlan as any;
// const FoodLogModel = FoodLog as any;
// const MealPlanModel = MealPlan as any;
// const ProgressPhotoModel = ProgressPhoto as any;
// const BodyMeasurementModel = BodyMeasurement as any;
// const StreakModel = Streak as any;

// let localDB: {
//   users: any[];
//   workouts: any[];
//   workoutPlans: any[];
//   foodLogs: any[];
//   mealPlans: any[];
//   progressPhotos: any[];
//   bodyMeasurements: any[];
//   streaks: any[];
//   exerciseLibrary: any[];
//   foodDatabase: any[];
// } = {
//   users: [],
//   workouts: [],
//   workoutPlans: [],
//   foodLogs: [],
//   mealPlans: [],
//   progressPhotos: [],
//   bodyMeasurements: [],
//   streaks: [],
//   exerciseLibrary: [],
//   foodDatabase: [],
// };

// const DEFAULT_EXERCISES = [
//   { id: "ex1", name: "Outdoor Run", category: "Running", intensity: "High", metValue: 9.8 },
//   { id: "ex2", name: "Brisk Walk", category: "Walking", intensity: "Low", metValue: 3.5 },
//   { id: "ex3", name: "Sprinting", category: "Running", intensity: "High", metValue: 11.5 },
//   { id: "ex4", name: "Road Cycling", category: "Cycling", intensity: "Medium", metValue: 7.5 },
//   { id: "ex5", name: "Leisure Swimming", category: "Swimming", intensity: "Medium", metValue: 5.8 },
//   { id: "ex6", name: "Squats & Deadlifts", category: "Weight Training", intensity: "High", metValue: 6.0 },
//   { id: "ex7", name: "Dumbbell Press", category: "Weight Training", intensity: "Medium", metValue: 4.5 },
//   { id: "ex8", name: "Vinyasa Flow Yoga", category: "Yoga", intensity: "Low", metValue: 3.2 },
//   { id: "ex9", name: "HIIT Tabata Cardio", category: "HIIT", intensity: "High", metValue: 8.5 },
//   { id: "ex10", name: "AMRAP WOD", category: "CrossFit", intensity: "High", metValue: 9.0 }
// ];

// const DEFAULT_FOODS = [
//   { id: "f1", name: "Chicken Breast (100g cooked)", calories: 165, protein: 31, fat: 3.6, carbs: 0, sugar: 0, sodium: 74 },
//   { id: "f2", name: "White Rice (100g cooked)", calories: 130, protein: 2.7, fat: 0.3, carbs: 28, sugar: 0, sodium: 1 },
//   { id: "f3", name: "Whole Egg (1 large boiled)", calories: 78, protein: 6.3, fat: 5.3, carbs: 0.6, sugar: 0.6, sodium: 62 },
//   { id: "f4", name: "Oatmeal (1 cup cooked)", calories: 154, protein: 5.5, fat: 2.7, carbs: 27, sugar: 1.1, sodium: 2 },
//   { id: "f5", name: "Bananas (1 medium)", calories: 105, protein: 1.3, fat: 0.3, carbs: 27, sugar: 14, sodium: 1 },
//   { id: "f6", name: "Whey Protein Shake (1 scoop)", calories: 120, protein: 24, fat: 1.5, carbs: 3, sugar: 1, sodium: 50 },
//   { id: "f7", name: "Almonds (1 oz / 28g)", calories: 164, protein: 6, fat: 14, carbs: 6, sugar: 1.2, sodium: 1 },
//   { id: "f8", name: "Greek Yogurt (150g non-fat)", calories: 95, protein: 15, fat: 0.5, carbs: 6, sugar: 5, sodium: 70 },
//   { id: "f9", name: "Salmon Fillet (100g grilled)", calories: 206, protein: 22, fat: 12, carbs: 0, sugar: 0, sodium: 59 },
//   { id: "f10", name: "Broccoli (100g steamed)", calories: 35, protein: 2.4, fat: 0.4, carbs: 7, sugar: 1.5, sodium: 33 },
//   { id: "f11", name: "Avocado (1 medium)", calories: 240, protein: 3, fat: 22, carbs: 12, sugar: 0.5, sodium: 10 },
//   { id: "f12", name: "Sweet Potato (100g baked)", calories: 90, protein: 2, fat: 0.2, carbs: 21, sugar: 6, sodium: 36 }
// ];

// function loadLocalData() {
//   try {
//     if (fs.existsSync(DATA_STORE_PATH)) {
//       const parsed = JSON.parse(fs.readFileSync(DATA_STORE_PATH, "utf-8"));
//       localDB = { ...localDB, ...parsed };
//     } else {
//       localDB.exerciseLibrary = [...DEFAULT_EXERCISES];
//       localDB.foodDatabase = [...DEFAULT_FOODS];
//       saveLocalData();
//     }
//   } catch (err) {
//     console.error("Local data load fallback error", err);
//     localDB.exerciseLibrary = [...DEFAULT_EXERCISES];
//     localDB.foodDatabase = [...DEFAULT_FOODS];
//   }
// }

// function saveLocalData() {
//   try {
//     fs.writeFileSync(DATA_STORE_PATH, JSON.stringify(localDB, null, 2), "utf-8");
//   } catch (err) {
//     console.error("Failed to write to local DB", err);
//   }
// }

// loadLocalData();

// export class DBService {
//   private static isConnected = false;

//   static async connect() {
//     const uri = process.env.MONGODB_URI;
//     if (!uri || uri === "MY_MONGODB_URI" || uri.trim() === "" || uri.includes("your-mongodb-uri")) {
//       console.log("No valid MONGODB_URI configured. FitTrack running in standalone JSON local storage mode.");
//       this.isConnected = false;
//       return false;
//     }

//     try {
//       await mongoose.connect(uri);
//       this.isConnected = true;
//       console.log("MongoDB instance linked successfully with FitTrack schemas.");
//       return true;
//     } catch (err) {
//       console.error("MongoDB integration failed on launch, falling back to local file storage:", err);
//       this.isConnected = false;
//       return false;
//     }
//   }

//   static get isMongoConnected() {
//     return this.isConnected;
//   }

//   private static sanitize<T>(obj: any): T {
//     if (!obj) return null as unknown as T;
//     const result = { ...(obj.toObject ? obj.toObject() : obj) };
//     if (result._id && !result.id) {
//       result.id = result._id.toString();
//     }
//     return result as T;
//   }

//   private static sanitizeArr<T>(arr: any[]): T[] {
//     return (arr || []).map(item => this.sanitize<T>(item));
//   }

//   // 1. USER METHODS
//   static users = {
//     async findOne(query: { email?: string; id?: string }) {
//       if (DBService.isMongoConnected) {
//         let u;
//         if (query.email) {
//           u = await UserModel.findOne({ email: query.email.toLowerCase() });
//         } else if (query.id) {
//           u = await UserModel.findById(query.id);
//         }
//         return DBService.sanitize<any>(u);
//       } else {
//         if (query.email) {
//           return localDB.users.find(u => u.email.toLowerCase() === query.email?.toLowerCase()) || null;
//         } else if (query.id) {
//           return localDB.users.find(u => u.id === query.id) || null;
//         }
//         return null;
//       }
//     },

//     async create(data: any) {
//       if (DBService.isMongoConnected) {
//         const u = new UserModel(data);
//         await u.save();
//         return DBService.sanitize<any>(u);
//       } else {
//         const id = data.id || "user_" + Math.random().toString(36).substring(2, 9);
//         const newUser = { ...data, id };
//         localDB.users.push(newUser);
//         saveLocalData();
//         return newUser;
//       }
//     },

//     async findByIdAndUpdate(id: string, updateData: any) {
//       if (DBService.isMongoConnected) {
//         const u = await UserModel.findByIdAndUpdate(id, updateData, { new: true });
//         return DBService.sanitize<any>(u);
//       } else {
//         const idx = localDB.users.findIndex(u => u.id === id);
//         if (idx === -1) return null;
//         localDB.users[idx] = { ...localDB.users[idx], ...updateData };
//         saveLocalData();
//         return localDB.users[idx];
//       }
//     },

//     async find() {
//       if (DBService.isMongoConnected) {
//         const users = await UserModel.find({});
//         return DBService.sanitizeArr<any>(users);
//       } else {
//         return localDB.users;
//       }
//     },

//     async countDocuments() {
//       if (DBService.isMongoConnected) {
//         return await UserModel.countDocuments({});
//       } else {
//         return localDB.users.length;
//       }
//     }
//   };

//   // 2. WORKOUTS METHODS
//   static workouts = {
//     async find(query: { userId: string }) {
//       if (DBService.isMongoConnected) {
//         const res = await WorkoutModel.find({ userId: query.userId }).sort({ date: -1 });
//         return DBService.sanitizeArr<any>(res);
//       } else {
//         return localDB.workouts
//           .filter(w => w.userId === query.userId)
//           .sort((a, b) => b.date.localeCompare(a.date));
//       }
//     },

//     async create(data: any) {
//       if (DBService.isMongoConnected) {
//         const w = new WorkoutModel(data);
//         await w.save();
//         return DBService.sanitize<any>(w);
//       } else {
//         const id = "workout_" + Math.random().toString(36).substring(2, 9);
//         const newW = { ...data, id };
//         localDB.workouts.push(newW);
//         saveLocalData();
//         return newW;
//       }
//     },

//     async findByIdAndUpdate(id: string, userId: string, updateData: any) {
//       if (DBService.isMongoConnected) {
//         const w = await WorkoutModel.findOneAndUpdate({ _id: id, userId }, updateData, { new: true });
//         return DBService.sanitize<any>(w);
//       } else {
//         const idx = localDB.workouts.findIndex(w => w.id === id && w.userId === userId);
//         if (idx === -1) return null;
//         localDB.workouts[idx] = { ...localDB.workouts[idx], ...updateData };
//         saveLocalData();
//         return localDB.workouts[idx];
//       }
//     },

//     async deleteOne(id: string, userId: string) {
//       if (DBService.isMongoConnected) {
//         const res = await WorkoutModel.deleteOne({ _id: id, userId });
//         return res.deletedCount > 0;
//       } else {
//         const idx = localDB.workouts.findIndex(w => w.id === id && w.userId === userId);
//         if (idx === -1) return false;
//         localDB.workouts.splice(idx, 1);
//         saveLocalData();
//         return true;
//       }
//     },

//     async countDocuments() {
//       if (DBService.isMongoConnected) {
//         return await WorkoutModel.countDocuments({});
//       } else {
//         return localDB.workouts.length;
//       }
//     }
//   };

//   // 3. WORKOUT PLANS METHODS (AI Generated)
//   static workoutPlans = {
//     async find(query: { userId: string }) {
//       if (DBService.isMongoConnected) {
//         const logs = await WorkoutPlanModel.find({ userId: query.userId }).sort({ createdAt: -1 });
//         return DBService.sanitizeArr<any>(logs);
//       } else {
//         return localDB.workoutPlans
//           .filter(p => p.userId === query.userId)
//           .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
//       }
//     },

//     async create(data: any) {
//       if (DBService.isMongoConnected) {
//         const plan = new WorkoutPlanModel(data);
//         await plan.save();
//         return DBService.sanitize<any>(plan);
//       } else {
//         const id = "wplan_" + Math.random().toString(36).substring(2, 9);
//         const newPlan = { ...data, id };
//         localDB.workoutPlans.push(newPlan);
//         saveLocalData();
//         return newPlan;
//       }
//     },

//     async deleteOne(id: string, userId: string) {
//       if (DBService.isMongoConnected) {
//         const res = await WorkoutPlanModel.deleteOne({ _id: id, userId });
//         return res.deletedCount > 0;
//       } else {
//         const idx = localDB.workoutPlans.findIndex(p => p.id === id && p.userId === userId);
//         if (idx === -1) return false;
//         localDB.workoutPlans.splice(idx, 1);
//         saveLocalData();
//         return true;
//       }
//     }
//   };

//   // 4. FOOD DIARY / NUTRITION METHODS
//   static foodLogs = {
//     async find(query: { userId: string }) {
//       if (DBService.isMongoConnected) {
//         const res = await FoodLogModel.find({ userId: query.userId }).sort({ date: -1 });
//         return DBService.sanitizeArr<any>(res);
//       } else {
//         return localDB.foodLogs
//           .filter(f => f.userId === query.userId)
//           .sort((a, b) => b.date.localeCompare(a.date));
//       }
//     },

//     async create(data: any) {
//       if (DBService.isMongoConnected) {
//         const f = new FoodLogModel(data);
//         await f.save();
//         return DBService.sanitize<any>(f);
//       } else {
//         const id = "food_" + Math.random().toString(36).substring(2, 9);
//         const newF = { ...data, id };
//         localDB.foodLogs.push(newF);
//         saveLocalData();
//         return newF;
//       }
//     },

//     async findByIdAndUpdate(id: string, userId: string, updateData: any) {
//       if (DBService.isMongoConnected) {
//         const f = await FoodLogModel.findOneAndUpdate({ _id: id, userId }, updateData, { new: true });
//         return DBService.sanitize<any>(f);
//       } else {
//         const idx = localDB.foodLogs.findIndex(f => f.id === id && f.userId === userId);
//         if (idx === -1) return null;
//         localDB.foodLogs[idx] = { ...localDB.foodLogs[idx], ...updateData };
//         saveLocalData();
//         return localDB.foodLogs[idx];
//       }
//     },

//     async deleteOne(id: string, userId: string) {
//       if (DBService.isMongoConnected) {
//         const res = await FoodLogModel.deleteOne({ _id: id, userId });
//         return res.deletedCount > 0;
//       } else {
//         const idx = localDB.foodLogs.findIndex(f => f.id === id && f.userId === userId);
//         if (idx === -1) return false;
//         localDB.foodLogs.splice(idx, 1);
//         saveLocalData();
//         return true;
//       }
//     },

//     async countDocuments() {
//       if (DBService.isMongoConnected) {
//         return await FoodLogModel.countDocuments({});
//       } else {
//         return localDB.foodLogs.length;
//       }
//     }
//   };

//   // 5. MEAL PLANS METHODS
//   static mealPlans = {
//     async find(query: { userId: string }) {
//       if (DBService.isMongoConnected) {
//         const res = await MealPlanModel.find({ userId: query.userId }).sort({ createdAt: -1 });
//         return DBService.sanitizeArr<any>(res);
//       } else {
//         return localDB.mealPlans
//           .filter(m => m.userId === query.userId)
//           .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
//       }
//     },

//     async create(data: any) {
//       if (DBService.isMongoConnected) {
//         const m = new MealPlanModel(data);
//         await m.save();
//         return DBService.sanitize<any>(m);
//       } else {
//         const id = "mplan_" + Math.random().toString(36).substring(2, 9);
//         const newPlan = { ...data, id };
//         localDB.mealPlans.push(newPlan);
//         saveLocalData();
//         return newPlan;
//       }
//     },

//     async deleteOne(id: string, userId: string) {
//       if (DBService.isMongoConnected) {
//         const res = await MealPlanModel.deleteOne({ _id: id, userId });
//         return res.deletedCount > 0;
//       } else {
//         const idx = localDB.mealPlans.findIndex(m => m.id === id && m.userId === userId);
//         if (idx === -1) return false;
//         localDB.mealPlans.splice(idx, 1);
//         saveLocalData();
//         return true;
//       }
//     }
//   };

//   // 6. PROGRESS GALLERY METHODS
//   static progressPhotos = {
//     async find(query: { userId: string }) {
//       if (DBService.isMongoConnected) {
//         const res = await ProgressPhotoModel.find({ userId: query.userId }).sort({ date: -1 });
//         return DBService.sanitizeArr<any>(res);
//       } else {
//         return localDB.progressPhotos
//           .filter(p => p.userId === query.userId)
//           .sort((a, b) => b.date.localeCompare(a.date));
//       }
//     },

//     async create(data: any) {
//       if (DBService.isMongoConnected) {
//         const p = new ProgressPhotoModel(data);
//         await p.save();
//         return DBService.sanitize<any>(p);
//       } else {
//         const id = "photo_" + Math.random().toString(36).substring(2, 9);
//         const newPhoto = { ...data, id };
//         localDB.progressPhotos.push(newPhoto);
//         saveLocalData();
//         return newPhoto;
//       }
//     },

//     async deleteOne(id: string, userId: string) {
//       if (DBService.isMongoConnected) {
//         const res = await ProgressPhotoModel.deleteOne({ _id: id, userId });
//         return res.deletedCount > 0;
//       } else {
//         const idx = localDB.progressPhotos.findIndex(p => p.id === id && p.userId === userId);
//         if (idx === -1) return false;
//         localDB.progressPhotos.splice(idx, 1);
//         saveLocalData();
//         return true;
//       }
//     }
//   };

//   // 7. BODY MEASUREMENTS METHODS
//   static bodyMeasurements = {
//     async find(query: { userId: string }) {
//       if (DBService.isMongoConnected) {
//         const res = await BodyMeasurementModel.find({ userId: query.userId }).sort({ date: 1 });
//         return DBService.sanitizeArr<any>(res);
//       } else {
//         return localDB.bodyMeasurements
//           .filter(b => b.userId === query.userId)
//           .sort((a, b) => a.date.localeCompare(b.date));
//       }
//     },

//     async create(data: any) {
//       if (DBService.isMongoConnected) {
//         const bm = new BodyMeasurementModel(data);
//         await bm.save();
//         return DBService.sanitize<any>(bm);
//       } else {
//         const id = "bm_" + Math.random().toString(36).substring(2, 9);
//         const newBm = { ...data, id };
//         localDB.bodyMeasurements.push(newBm);
//         saveLocalData();
//         return newBm;
//       }
//     },

//     async findOne(query: { userId: string; date: string }) {
//       if (DBService.isMongoConnected) {
//         const res = await BodyMeasurementModel.findOne({ userId: query.userId, date: query.date });
//         return DBService.sanitize<any>(res);
//       } else {
//         return localDB.bodyMeasurements.find(bm => bm.userId === query.userId && bm.date === query.date) || null;
//       }
//     },

//     async findOneAndUpdate(query: { userId: string; date: string }, updateData: any) {
//       if (DBService.isMongoConnected) {
//         const res = await BodyMeasurementModel.findOneAndUpdate(
//           { userId: query.userId, date: query.date },
//           updateData,
//           { new: true, upsert: true }
//         );
//         return DBService.sanitize<any>(res);
//       } else {
//         let bm = localDB.bodyMeasurements.find(b => b.userId === query.userId && b.date === query.date);
//         if (bm) {
//           Object.assign(bm, updateData);
//         } else {
//           bm = {
//             id: "bm_" + Math.random().toString(36).substring(2, 9),
//             userId: query.userId,
//             date: query.date,
//             ...updateData
//           };
//           localDB.bodyMeasurements.push(bm);
//         }
//         saveLocalData();
//         return bm;
//       }
//     },

//     async deleteOne(id: string, userId: string) {
//       if (DBService.isMongoConnected) {
//         const res = await BodyMeasurementModel.deleteOne({ _id: id, userId });
//         return res.deletedCount > 0;
//       } else {
//         const idx = localDB.bodyMeasurements.findIndex(b => b.id === id && b.userId === userId);
//         if (idx === -1) return false;
//         localDB.bodyMeasurements.splice(idx, 1);
//         saveLocalData();
//         return true;
//       }
//     }
//   };

//   // 8. STREAKS METHODS
//   static streaks = {
//     async findOne(query: { userId: string }) {
//       if (DBService.isMongoConnected) {
//         const s = await StreakModel.findOne({ userId: query.userId });
//         return DBService.sanitize<any>(s);
//       } else {
//         return localDB.streaks.find(s => s.userId === query.userId) || null;
//       }
//     },

//     async updateOne(query: { userId: string }, updateData: any) {
//       if (DBService.isMongoConnected) {
//         const res = await StreakModel.findOneAndUpdate(
//           { userId: query.userId },
//           updateData,
//           { new: true, upsert: true }
//         );
//         return DBService.sanitize<any>(res);
//       } else {
//         let s = localDB.streaks.find(item => item.userId === query.userId);
//         if (!s) {
//           s = {
//             id: "streak_" + Math.random().toString(36).substring(2, 9),
//             userId: query.userId,
//             workoutStreak: 0,
//             nutritionStreak: 0,
//             weightTrackerStreak: 0,
//           };
//           localDB.streaks.push(s);
//         }
//         Object.assign(s, updateData);
//         saveLocalData();
//         return s;
//       }
//     }
//   };

//   // 9. EXERCISE & FOOD GLOBAL LIBRARIES (For search & seed preloads)
//   static exerciseLibrary = {
//     async find(queryStr: string = "") {
//       const q = queryStr.toLowerCase();
//       return DEFAULT_EXERCISES.filter(ex => ex.name.toLowerCase().includes(q) || ex.category.toLowerCase().includes(q));
//     },
//     async create(data: any) {
//       localDB.exerciseLibrary.push(data);
//       saveLocalData();
//       return data;
//     },
//     async countDocuments() {
//       return localDB.exerciseLibrary.length;
//     }
//   };

//   static foodDatabase = {
//     async find(queryStr: string = "") {
//       const q = queryStr.toLowerCase();
//       return localDB.foodDatabase.filter(food => food.name.toLowerCase().includes(q));
//     },
//     async create(data: any) {
//       localDB.foodDatabase.push(data);
//       saveLocalData();
//       return data;
//     },
//     async countDocuments() {
//       return localDB.foodDatabase.length;
//     }
//   };
// }

// ------new one  
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { User } from "../models/User";
import { Workout } from "../models/Workout";
import { WorkoutPlan } from "../models/WorkoutPlan";
import { FoodLog } from "../models/FoodLog";
import { MealPlan } from "../models/MealPlan";
import { ProgressPhoto } from "../models/ProgressPhoto";
import { BodyMeasurement } from "../models/BodyMeasurement";
import { Streak } from "../models/Streak";

const DATA_STORE_PATH = path.join(process.cwd(), "data_store.json");

const UserModel = User as any;
const WorkoutModel = Workout as any;
const WorkoutPlanModel = WorkoutPlan as any;
const FoodLogModel = FoodLog as any;
const MealPlanModel = MealPlan as any;
const ProgressPhotoModel = ProgressPhoto as any;
const BodyMeasurementModel = BodyMeasurement as any;
const StreakModel = Streak as any;

let localDB: {
  users: any[];
  workouts: any[];
  workoutPlans: any[];
  foodLogs: any[];
  mealPlans: any[];
  progressPhotos: any[];
  bodyMeasurements: any[];
  streaks: any[];
  exerciseLibrary: any[];
  foodDatabase: any[];
} = {
  users: [],
  workouts: [],
  workoutPlans: [],
  foodLogs: [],
  mealPlans: [],
  progressPhotos: [],
  bodyMeasurements: [],
  streaks: [],
  exerciseLibrary: [],
  foodDatabase: [],
};

const DEFAULT_EXERCISES = [
  { id: "ex1", name: "Outdoor Run", category: "Running", intensity: "High", metValue: 9.8 },
  { id: "ex2", name: "Brisk Walk", category: "Walking", intensity: "Low", metValue: 3.5 },
  { id: "ex3", name: "Sprinting", category: "Running", intensity: "High", metValue: 11.5 },
  { id: "ex4", name: "Road Cycling", category: "Cycling", intensity: "Medium", metValue: 7.5 },
  { id: "ex5", name: "Leisure Swimming", category: "Swimming", intensity: "Medium", metValue: 5.8 },
  { id: "ex6", name: "Squats & Deadlifts", category: "Weight Training", intensity: "High", metValue: 6.0 },
  { id: "ex7", name: "Dumbbell Press", category: "Weight Training", intensity: "Medium", metValue: 4.5 },
  { id: "ex8", name: "Vinyasa Flow Yoga", category: "Yoga", intensity: "Low", metValue: 3.2 },
  { id: "ex9", name: "HIIT Tabata Cardio", category: "HIIT", intensity: "High", metValue: 8.5 },
  { id: "ex10", name: "AMRAP WOD", category: "CrossFit", intensity: "High", metValue: 9.0 }
];

const DEFAULT_FOODS = [
  { id: "f1", name: "Chicken Breast (100g cooked)", calories: 165, protein: 31, fat: 3.6, carbs: 0, sugar: 0, sodium: 74 },
  { id: "f2", name: "White Rice (100g cooked)", calories: 130, protein: 2.7, fat: 0.3, carbs: 28, sugar: 0, sodium: 1 },
  { id: "f3", name: "Whole Egg (1 large boiled)", calories: 78, protein: 6.3, fat: 5.3, carbs: 0.6, sugar: 0.6, sodium: 62 },
  { id: "f4", name: "Oatmeal (1 cup cooked)", calories: 154, protein: 5.5, fat: 2.7, carbs: 27, sugar: 1.1, sodium: 2 },
  { id: "f5", name: "Bananas (1 medium)", calories: 105, protein: 1.3, fat: 0.3, carbs: 27, sugar: 14, sodium: 1 },
  { id: "f6", name: "Whey Protein Shake (1 scoop)", calories: 120, protein: 24, fat: 1.5, carbs: 3, sugar: 1, sodium: 50 },
  { id: "f7", name: "Almonds (1 oz / 28g)", calories: 164, protein: 6, fat: 14, carbs: 6, sugar: 1.2, sodium: 1 },
  { id: "f8", name: "Greek Yogurt (150g non-fat)", calories: 95, protein: 15, fat: 0.5, carbs: 6, sugar: 5, sodium: 70 },
  { id: "f9", name: "Salmon Fillet (100g grilled)", calories: 206, protein: 22, fat: 12, carbs: 0, sugar: 0, sodium: 59 },
  { id: "f10", name: "Broccoli (100g steamed)", calories: 35, protein: 2.4, fat: 0.4, carbs: 7, sugar: 1.5, sodium: 33 },
  { id: "f11", name: "Avocado (1 medium)", calories: 240, protein: 3, fat: 22, carbs: 12, sugar: 0.5, sodium: 10 },
  { id: "f12", name: "Sweet Potato (100g baked)", calories: 90, protein: 2, fat: 0.2, carbs: 21, sugar: 6, sodium: 36 }
];

function loadLocalData() {
  try {
    if (fs.existsSync(DATA_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_STORE_PATH, "utf-8"));
      localDB = { ...localDB, ...parsed };
    } else {
      localDB.exerciseLibrary = [...DEFAULT_EXERCISES];
      localDB.foodDatabase = [...DEFAULT_FOODS];
      saveLocalData();
    }
  } catch (err) {
    console.error("Local data load fallback error", err);
    localDB.exerciseLibrary = [...DEFAULT_EXERCISES];
    localDB.foodDatabase = [...DEFAULT_FOODS];
  }
}

function saveLocalData() {
  try {
    fs.writeFileSync(DATA_STORE_PATH, JSON.stringify(localDB, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write to local DB", err);
  }
}

loadLocalData();

export class DBService {
  private static isConnected = false;

  static async connect() {
    const uri = process.env.MONGODB_URI;
    if (!uri || uri === "MY_MONGODB_URI" || uri.trim() === "" || uri.includes("your-mongodb-uri")) {
      console.log("No valid MONGODB_URI configured. FitTrack running in standalone JSON local storage mode.");
      this.isConnected = false;
      return false;
    }

    try {
      await mongoose.connect(uri);
      this.isConnected = true;
      console.log("MongoDB instance linked successfully with FitTrack schemas.");
      return true;
    } catch (err) {
      console.error("MongoDB integration failed on launch, falling back to local file storage:", err);
      this.isConnected = false;
      return false;
    }
  }

  static get isMongoConnected() {
    return this.isConnected;
  }

  private static sanitize<T>(obj: any): T {
    if (!obj) return null as unknown as T;
    const result = { ...(obj.toObject ? obj.toObject() : obj) };
    if (result._id && !result.id) {
      result.id = result._id.toString();
    }
    return result as T;
  }

  private static sanitizeArr<T>(arr: any[]): T[] {
    return (arr || []).map(item => this.sanitize<T>(item));
  }

  // 1. USER METHODS
  static users = {
    async findOne(query: { email?: string; id?: string }) {
      if (DBService.isMongoConnected) {
        let u;
        if (query.email) {
          u = await UserModel.findOne({ email: query.email.toLowerCase() });
        } else if (query.id) {
          if (mongoose.Types.ObjectId.isValid(query.id)) {
            u = await UserModel.findById(query.id);
          } else {
            u = null;
          }
        }
        return DBService.sanitize<any>(u);
      } else {
        if (query.email) {
          return localDB.users.find(u => u.email.toLowerCase() === query.email?.toLowerCase()) || null;
        } else if (query.id) {
          return localDB.users.find(u => u.id === query.id) || null;
        }
        return null;
      }
    },

    async findOneByResetToken(token: string) {
      if (DBService.isMongoConnected) {
        const u = await UserModel.findOne({
          resetPasswordToken: token,
          resetPasswordExpires: { $gt: new Date() }
        });
        return DBService.sanitize<any>(u);
      } else {
        return localDB.users.find((u: any) => 
          u.resetPasswordToken === token && 
          u.resetPasswordExpires && 
          new Date(u.resetPasswordExpires).getTime() > Date.now()
        ) || null;
      }
    },

    async create(data: any) {
      if (DBService.isMongoConnected) {
        const u = new UserModel(data);
        await u.save();
        return DBService.sanitize<any>(u);
      } else {
        const id = data.id || "user_" + Math.random().toString(36).substring(2, 9);
        const newUser = { ...data, id };
        localDB.users.push(newUser);
        saveLocalData();
        return newUser;
      }
    },

    async findByIdAndUpdate(id: string, updateData: any) {
      if (DBService.isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) {
          return null;
        }
        const u = await UserModel.findByIdAndUpdate(id, updateData, { new: true });
        return DBService.sanitize<any>(u);
      } else {
        const idx = localDB.users.findIndex(u => u.id === id);
        if (idx === -1) return null;
        localDB.users[idx] = { ...localDB.users[idx], ...updateData };
        saveLocalData();
        return localDB.users[idx];
      }
    },

    async find() {
      if (DBService.isMongoConnected) {
        const users = await UserModel.find({});
        return DBService.sanitizeArr<any>(users);
      } else {
        return localDB.users;
      }
    },

    async countDocuments() {
      if (DBService.isMongoConnected) {
        return await UserModel.countDocuments({});
      } else {
        return localDB.users.length;
      }
    }
  };

  // 2. WORKOUTS METHODS
  static workouts = {
    async find(query: { userId: string }) {
      if (DBService.isMongoConnected) {
        const res = await WorkoutModel.find({ userId: query.userId }).sort({ date: -1 });
        return DBService.sanitizeArr<any>(res);
      } else {
        return localDB.workouts
          .filter(w => w.userId === query.userId)
          .sort((a, b) => b.date.localeCompare(a.date));
      }
    },

    async create(data: any) {
      if (DBService.isMongoConnected) {
        const w = new WorkoutModel(data);
        await w.save();
        return DBService.sanitize<any>(w);
      } else {
        const id = "workout_" + Math.random().toString(36).substring(2, 9);
        const newW = { ...data, id };
        localDB.workouts.push(newW);
        saveLocalData();
        return newW;
      }
    },

    async findByIdAndUpdate(id: any, userId?: string, updateData?: any) {
      if (DBService.isMongoConnected) {
        const filter = typeof id === 'object' ? id : { _id: id, userId };
        const data = typeof id === 'object' ? userId : updateData;
        const w = await WorkoutModel.findOneAndUpdate(filter, data, { new: true });
        return DBService.sanitize<any>(w);
      } else {
        const targetId = typeof id === 'object' ? id._id : id;
        const targetUserId = typeof id === 'object' ? id.userId : userId;
        const data = typeof id === 'object' ? userId : updateData;
        const idx = localDB.workouts.findIndex(w => w.id === targetId && w.userId === targetUserId);
        if (idx === -1) return null;
        localDB.workouts[idx] = { ...localDB.workouts[idx], ...data };
        saveLocalData();
        return localDB.workouts[idx];
      }
    },

    // Fixed Polymorphic Deletion
    async deleteOne(idOrQuery: any, userId?: string) {
      if (DBService.isMongoConnected) {
        let query = typeof idOrQuery === 'object' ? { ...idOrQuery } : { _id: idOrQuery, userId };
        if (query._id && typeof query._id === "string" && mongoose.Types.ObjectId.isValid(query._id)) {
          query._id = new mongoose.Types.ObjectId(query._id);
        }
        console.log(`[DBSERVICE deleteOne] Model: WorkoutModel, idOrQuery:`, idOrQuery, `userId:`, userId, `Query executed:`, query);
        const res = await WorkoutModel.deleteOne(query);
        console.log(`[DBSERVICE deleteOne RESULT] Model: WorkoutModel, deletedCount:`, res.deletedCount);
        return res.deletedCount > 0;
      } else {
        const id = typeof idOrQuery === 'object' ? (idOrQuery._id || idOrQuery.id) : idOrQuery;
        const uId = typeof idOrQuery === 'object' ? idOrQuery.userId : userId;
        const idx = localDB.workouts.findIndex(w => w.id === id && w.userId === uId);
        if (idx === -1) return false;
        localDB.workouts.splice(idx, 1);
        saveLocalData();
        return true;
      }
    },

    async countDocuments() {
      if (DBService.isMongoConnected) {
        return await WorkoutModel.countDocuments({});
      } else {
        return localDB.workouts.length;
      }
    }
  };

  // 3. WORKOUT PLANS METHODS (AI Generated)
  static workoutPlans = {
    async find(query: { userId: string }) {
      if (DBService.isMongoConnected) {
        const logs = await WorkoutPlanModel.find({ userId: query.userId }).sort({ createdAt: -1 });
        return DBService.sanitizeArr<any>(logs);
      } else {
        return localDB.workoutPlans
          .filter(p => p.userId === query.userId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
    },

    async create(data: any) {
      if (DBService.isMongoConnected) {
        const plan = new WorkoutPlanModel(data);
        await plan.save();
        return DBService.sanitize<any>(plan);
      } else {
        const id = "wplan_" + Math.random().toString(36).substring(2, 9);
        const newPlan = { ...data, id };
        localDB.workoutPlans.push(newPlan);
        saveLocalData();
        return newPlan;
      }
    },

    async findByIdAndUpdate(id: any, userId?: string, updateData?: any) {
      if (DBService.isMongoConnected) {
        const filter = typeof id === 'object' ? id : { _id: id, userId };
        const data = typeof id === 'object' ? userId : updateData;
        const p = await WorkoutPlanModel.findOneAndUpdate(filter, data, { new: true });
        return DBService.sanitize<any>(p);
      } else {
        const targetId = typeof id === 'object' ? id._id : id;
        const targetUserId = typeof id === 'object' ? id.userId : userId;
        const data = typeof id === 'object' ? userId : updateData;
        const idx = localDB.workoutPlans.findIndex(p => p.id === targetId && p.userId === targetUserId);
        if (idx === -1) return null;
        localDB.workoutPlans[idx] = { ...localDB.workoutPlans[idx], ...data };
        saveLocalData();
        return localDB.workoutPlans[idx];
      }
    },

    // Fixed Polymorphic Deletion
    async deleteOne(idOrQuery: any, userId?: string) {
      if (DBService.isMongoConnected) {
        let query = typeof idOrQuery === 'object' ? { ...idOrQuery } : { _id: idOrQuery, userId };
        if (query._id && typeof query._id === "string" && mongoose.Types.ObjectId.isValid(query._id)) {
          query._id = new mongoose.Types.ObjectId(query._id);
        }
        console.log(`[DBSERVICE deleteOne] Model: WorkoutPlanModel, idOrQuery:`, idOrQuery, `userId:`, userId, `Query executed:`, query);
        const res = await WorkoutPlanModel.deleteOne(query);
        console.log(`[DBSERVICE deleteOne RESULT] Model: WorkoutPlanModel, deletedCount:`, res.deletedCount);
        return res.deletedCount > 0;
      } else {
        const id = typeof idOrQuery === 'object' ? (idOrQuery._id || idOrQuery.id) : idOrQuery;
        const uId = typeof idOrQuery === 'object' ? idOrQuery.userId : userId;
        const idx = localDB.workoutPlans.findIndex(p => p.id === id && p.userId === uId);
        if (idx === -1) return false;
        localDB.workoutPlans.splice(idx, 1);
        saveLocalData();
        return true;
      }
    }
  };

  // 4. FOOD DIARY / NUTRITION METHODS
  static foodLogs = {
    async find(query: { userId: string }) {
      if (DBService.isMongoConnected) {
        const res = await FoodLogModel.find({ userId: query.userId }).sort({ date: -1 });
        return DBService.sanitizeArr<any>(res);
      } else {
        return localDB.foodLogs
          .filter(f => f.userId === query.userId)
          .sort((a, b) => b.date.localeCompare(a.date));
      }
    },

    async create(data: any) {
      if (DBService.isMongoConnected) {
        const f = new FoodLogModel(data);
        await f.save();
        return DBService.sanitize<any>(f);
      } else {
        const id = "food_" + Math.random().toString(36).substring(2, 9);
        const newF = { ...data, id };
        localDB.foodLogs.push(newF);
        saveLocalData();
        return newF;
      }
    },

    async findByIdAndUpdate(id: any, userId?: string, updateData?: any) {
      if (DBService.isMongoConnected) {
        const filter = typeof id === 'object' ? id : { _id: id, userId };
        const data = typeof id === 'object' ? userId : updateData;
        const f = await FoodLogModel.findOneAndUpdate(filter, data, { new: true });
        return DBService.sanitize<any>(f);
      } else {
        const targetId = typeof id === 'object' ? id._id : id;
        const targetUserId = typeof id === 'object' ? id.userId : userId;
        const data = typeof id === 'object' ? userId : updateData;
        const idx = localDB.foodLogs.findIndex(f => f.id === targetId && f.userId === targetUserId);
        if (idx === -1) return null;
        localDB.foodLogs[idx] = { ...localDB.foodLogs[idx], ...data };
        saveLocalData();
        return localDB.foodLogs[idx];
      }
    },

    // Fixed Polymorphic Deletion
    async deleteOne(idOrQuery: any, userId?: string) {
      if (DBService.isMongoConnected) {
        let query = typeof idOrQuery === 'object' ? { ...idOrQuery } : { _id: idOrQuery, userId };
        if (query._id && typeof query._id === "string" && mongoose.Types.ObjectId.isValid(query._id)) {
          query._id = new mongoose.Types.ObjectId(query._id);
        }
        console.log(`[DBSERVICE deleteOne] Model: FoodLogModel, idOrQuery:`, idOrQuery, `userId:`, userId, `Query executed:`, query);
        const res = await FoodLogModel.deleteOne(query);
        console.log(`[DBSERVICE deleteOne RESULT] Model: FoodLogModel, deletedCount:`, res.deletedCount);
        return res.deletedCount > 0;
      } else {
        const id = typeof idOrQuery === 'object' ? (idOrQuery._id || idOrQuery.id) : idOrQuery;
        const uId = typeof idOrQuery === 'object' ? idOrQuery.userId : userId;
        const idx = localDB.foodLogs.findIndex(f => f.id === id && f.userId === uId);
        if (idx === -1) return false;
        localDB.foodLogs.splice(idx, 1);
        saveLocalData();
        return true;
      }
    },

    async countDocuments() {
      if (DBService.isMongoConnected) {
        return await FoodLogModel.countDocuments({});
      } else {
        return localDB.foodLogs.length;
      }
    }
  };

  // 5. MEAL PLANS METHODS
  static mealPlans = {
    async find(query: { userId: string }) {
      if (DBService.isMongoConnected) {
        const res = await MealPlanModel.find({ userId: query.userId }).sort({ createdAt: -1 });
        return DBService.sanitizeArr<any>(res);
      } else {
        return localDB.mealPlans
          .filter(m => m.userId === query.userId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
    },

    async create(data: any) {
      if (DBService.isMongoConnected) {
        const m = new MealPlanModel(data);
        await m.save();
        return DBService.sanitize<any>(m);
      } else {
        const id = "mplan_" + Math.random().toString(36).substring(2, 9);
        const newPlan = { ...data, id };
        localDB.mealPlans.push(newPlan);
        saveLocalData();
        return newPlan;
      }
    },

    async findByIdAndUpdate(id: any, userId?: string, updateData?: any) {
      if (DBService.isMongoConnected) {
        const filter = typeof id === 'object' ? id : { _id: id, userId };
        const data = typeof id === 'object' ? userId : updateData;
        const m = await MealPlanModel.findOneAndUpdate(filter, data, { new: true });
        return DBService.sanitize<any>(m);
      } else {
        const targetId = typeof id === 'object' ? id._id : id;
        const targetUserId = typeof id === 'object' ? id.userId : userId;
        const data = typeof id === 'object' ? userId : updateData;
        const idx = localDB.mealPlans.findIndex(m => m.id === targetId && m.userId === targetUserId);
        if (idx === -1) return null;
        localDB.mealPlans[idx] = { ...localDB.mealPlans[idx], ...data };
        saveLocalData();
        return localDB.mealPlans[idx];
      }
    },

    // Fixed Polymorphic Deletion
    async deleteOne(idOrQuery: any, userId?: string) {
      if (DBService.isMongoConnected) {
        let query = typeof idOrQuery === 'object' ? { ...idOrQuery } : { _id: idOrQuery, userId };
        if (query._id && typeof query._id === "string" && mongoose.Types.ObjectId.isValid(query._id)) {
          query._id = new mongoose.Types.ObjectId(query._id);
        }
        console.log(`[DBSERVICE deleteOne] Model: MealPlanModel, idOrQuery:`, idOrQuery, `userId:`, userId, `Query executed:`, query);
        const res = await MealPlanModel.deleteOne(query);
        console.log(`[DBSERVICE deleteOne RESULT] Model: MealPlanModel, deletedCount:`, res.deletedCount);
        return res.deletedCount > 0;
      } else {
        const id = typeof idOrQuery === 'object' ? (idOrQuery._id || idOrQuery.id) : idOrQuery;
        const uId = typeof idOrQuery === 'object' ? idOrQuery.userId : userId;
        const idx = localDB.mealPlans.findIndex(m => m.id === id && m.userId === uId);
        if (idx === -1) return false;
        localDB.mealPlans.splice(idx, 1);
        saveLocalData();
        return true;
      }
    }
  };

  // 6. PROGRESS GALLERY METHODS
  static progressPhotos = {
    async find(query: { userId: string }) {
      if (DBService.isMongoConnected) {
        const res = await ProgressPhotoModel.find({ userId: query.userId }).sort({ date: -1 });
        return DBService.sanitizeArr<any>(res);
      } else {
        return localDB.progressPhotos
          .filter(p => p.userId === query.userId)
          .sort((a, b) => b.date.localeCompare(a.date));
      }
    },

    async create(data: any) {
      if (DBService.isMongoConnected) {
        const p = new ProgressPhotoModel(data);
        await p.save();
        return DBService.sanitize<any>(p);
      } else {
        const id = "photo_" + Math.random().toString(36).substring(2, 9);
        const newPhoto = { ...data, id };
        localDB.progressPhotos.push(newPhoto);
        saveLocalData();
        return newPhoto;
      }
    },

    async findByIdAndUpdate(id: any, userId?: string, updateData?: any) {
      if (DBService.isMongoConnected) {
        const filter = typeof id === 'object' ? id : { _id: id, userId };
        const data = typeof id === 'object' ? userId : updateData;
        const p = await ProgressPhotoModel.findOneAndUpdate(filter, data, { new: true });
        return DBService.sanitize<any>(p);
      } else {
        const targetId = typeof id === 'object' ? id._id : id;
        const targetUserId = typeof id === 'object' ? id.userId : userId;
        const data = typeof id === 'object' ? userId : updateData;
        const idx = localDB.progressPhotos.findIndex(p => p.id === targetId && p.userId === targetUserId);
        if (idx === -1) return null;
        localDB.progressPhotos[idx] = { ...localDB.progressPhotos[idx], ...data };
        saveLocalData();
        return localDB.progressPhotos[idx];
      }
    },

    // Fixed Polymorphic Deletion
    async deleteOne(idOrQuery: any, userId?: string) {
      if (DBService.isMongoConnected) {
        let query = typeof idOrQuery === 'object' ? { ...idOrQuery } : { _id: idOrQuery, userId };
        if (query._id && typeof query._id === "string" && mongoose.Types.ObjectId.isValid(query._id)) {
          query._id = new mongoose.Types.ObjectId(query._id);
        }
        console.log(`[DBSERVICE deleteOne] Model: ProgressPhotoModel, idOrQuery:`, idOrQuery, `userId:`, userId, `Query executed:`, query);
        const res = await ProgressPhotoModel.deleteOne(query);
        console.log(`[DBSERVICE deleteOne RESULT] Model: ProgressPhotoModel, deletedCount:`, res.deletedCount);
        return res.deletedCount > 0;
      } else {
        const id = typeof idOrQuery === 'object' ? (idOrQuery._id || idOrQuery.id) : idOrQuery;
        const uId = typeof idOrQuery === 'object' ? idOrQuery.userId : userId;
        const idx = localDB.progressPhotos.findIndex(p => p.id === id && p.userId === uId);
        if (idx === -1) return false;
        localDB.progressPhotos.splice(idx, 1);
        saveLocalData();
        return true;
      }
    }
  };

  // 7. BODY MEASUREMENTS METHODS
  static bodyMeasurements = {
    async find(query: { userId: string }) {
      if (DBService.isMongoConnected) {
        const res = await BodyMeasurementModel.find({ userId: query.userId }).sort({ date: 1 });
        return DBService.sanitizeArr<any>(res);
      } else {
        return localDB.bodyMeasurements
          .filter(b => b.userId === query.userId)
          .sort((a, b) => a.date.localeCompare(b.date));
      }
    },

    async create(data: any) {
      if (DBService.isMongoConnected) {
        const bm = new BodyMeasurementModel(data);
        await bm.save();
        return DBService.sanitize<any>(bm);
      } else {
        const id = "bm_" + Math.random().toString(36).substring(2, 9);
        const newBm = { ...data, id };
        localDB.bodyMeasurements.push(newBm);
        saveLocalData();
        return newBm;
      }
    },

    async findOne(query: { userId: string; date: string }) {
      if (DBService.isMongoConnected) {
        const res = await BodyMeasurementModel.findOne({ userId: query.userId, date: query.date });
        return DBService.sanitize<any>(res);
      } else {
        return localDB.bodyMeasurements.find(bm => bm.userId === query.userId && bm.date === query.date) || null;
      }
    },

    async findOneAndUpdate(query: { userId: string; date: string }, updateData: any) {
      if (DBService.isMongoConnected) {
        const res = await BodyMeasurementModel.findOneAndUpdate(
          { userId: query.userId, date: query.date },
          updateData,
          { new: true, upsert: true }
        );
        return DBService.sanitize<any>(res);
      } else {
        let bm = localDB.bodyMeasurements.find(b => b.userId === query.userId && b.date === query.date);
        if (bm) {
          Object.assign(bm, updateData);
        } else {
          bm = {
            id: "bm_" + Math.random().toString(36).substring(2, 9),
            userId: query.userId,
            date: query.date,
            ...updateData
          };
          localDB.bodyMeasurements.push(bm);
        }
        saveLocalData();
        return bm;
      }
    },

    // Fixed Polymorphic Deletion
    async deleteOne(idOrQuery: any, userId?: string) {
      if (DBService.isMongoConnected) {
        let query = typeof idOrQuery === 'object' ? { ...idOrQuery } : { _id: idOrQuery, userId };
        if (query._id && typeof query._id === "string" && mongoose.Types.ObjectId.isValid(query._id)) {
          query._id = new mongoose.Types.ObjectId(query._id);
        }
        const res = await BodyMeasurementModel.deleteOne(query);
        return res.deletedCount > 0;
      } else {
        const id = typeof idOrQuery === 'object' ? (idOrQuery._id || idOrQuery.id) : idOrQuery;
        const uId = typeof idOrQuery === 'object' ? idOrQuery.userId : userId;
        const idx = localDB.bodyMeasurements.findIndex(b => b.id === id && b.userId === uId);
        if (idx === -1) return false;
        localDB.bodyMeasurements.splice(idx, 1);
        saveLocalData();
        return true;
      }
    }
  };

  // 8. STREAKS METHODS
  static streaks = {
    async findOne(query: { userId: string }) {
      if (DBService.isMongoConnected) {
        const s = await StreakModel.findOne({ userId: query.userId });
        return DBService.sanitize<any>(s);
      } else {
        return localDB.streaks.find(s => s.userId === query.userId) || null;
      }
    },

    async updateOne(query: { userId: string }, updateData: any) {
      if (DBService.isMongoConnected) {
        const res = await StreakModel.findOneAndUpdate(
          { userId: query.userId },
          updateData,
          { new: true, upsert: true }
        );
        return DBService.sanitize<any>(res);
      } else {
        let s = localDB.streaks.find(item => item.userId === query.userId);
        if (!s) {
          s = {
            id: "streak_" + Math.random().toString(36).substring(2, 9),
            userId: query.userId,
            workoutStreak: 0,
            nutritionStreak: 0,
            weightTrackerStreak: 0,
          };
          localDB.streaks.push(s);
        }
        Object.assign(s, updateData);
        saveLocalData();
        return s;
      }
    }
  };

  // 9. EXERCISE & FOOD GLOBAL LIBRARIES
  static exerciseLibrary = {
    async find(queryStr: string = "") {
      const q = queryStr.toLowerCase();
      return DEFAULT_EXERCISES.filter(ex => ex.name.toLowerCase().includes(q) || ex.category.toLowerCase().includes(q));
    },
    async create(data: any) {
      localDB.exerciseLibrary.push(data);
      saveLocalData();
      return data;
    },
    async countDocuments() {
      return localDB.exerciseLibrary.length;
    }
  };

  static foodDatabase = {
    async find(queryStr: string = "") {
      const q = queryStr.toLowerCase();
      return localDB.foodDatabase.filter(food => food.name.toLowerCase().includes(q));
    },
    async create(data: any) {
      localDB.foodDatabase.push(data);
      saveLocalData();
      return data;
    },
    async countDocuments() {
      return localDB.foodDatabase.length;
    }
  };

  static async wipeUserDataAndAccount(userId: string) {
    if (DBService.isMongoConnected) {
      // 1. Delete associated data
      await WorkoutModel.deleteMany({ userId });
      await WorkoutPlanModel.deleteMany({ userId });
      await FoodLogModel.deleteMany({ userId });
      await MealPlanModel.deleteMany({ userId });
      await ProgressPhotoModel.deleteMany({ userId });
      await BodyMeasurementModel.deleteMany({ userId });
      await StreakModel.deleteMany({ userId });
      
      // 2. Delete the user
      await UserModel.deleteOne({ _id: userId });
    } else {
      // 1. Delete from localDB arrays
      localDB.workouts = localDB.workouts.filter((w: any) => w.userId !== userId);
      localDB.workoutPlans = localDB.workoutPlans.filter((p: any) => p.userId !== userId);
      localDB.foodLogs = localDB.foodLogs.filter((f: any) => f.userId !== userId);
      localDB.mealPlans = localDB.mealPlans.filter((m: any) => m.userId !== userId);
      localDB.progressPhotos = localDB.progressPhotos.filter((p: any) => p.userId !== userId);
      localDB.bodyMeasurements = localDB.bodyMeasurements.filter((b: any) => b.userId !== userId);
      localDB.streaks = localDB.streaks.filter((s: any) => s.userId !== userId);

      // 2. Delete from users localDB array
      localDB.users = localDB.users.filter((u: any) => u.id !== userId);
      saveLocalData();
    }
    console.log(`[ACCOUNT DELETED] Cleaned database records for userId: ${userId}`);
    return true;
  }
}
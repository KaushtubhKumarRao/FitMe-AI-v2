  
import {
  UserProfile,
  UserStreak,
  WorkoutLog,
  FoodLog,
  WorkoutPlan,
  MealPlan,
  ProgressPhoto,
  BodyMeasurement,
  USDAFoodResult
}from "../types";

const TOKEN_KEY = "fittrack_auth_token";

const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  if (options.method === "DELETE") {
    console.log(`[FRONTEND DELETE TRIGGERED] Endpoint: ${endpoint}, Method: DELETE`);
  }
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(endpoint, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
};

export const api = {
  auth: {
    setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
    getToken: () => localStorage.getItem(TOKEN_KEY),
    clearToken: () => localStorage.removeItem(TOKEN_KEY),
    isLoggedIn: () => !!localStorage.getItem(TOKEN_KEY),

    async signup(data: any): Promise<{ user: UserProfile; token: string }> {
      const res = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(data)
      });
      this.setToken(res.token);
      return res;
    },

    async login(data: any): Promise<{ user: UserProfile; streak: UserStreak; token: string }> {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(data)
      });
      this.setToken(res.token);
      return res;
    },

    async getProfile(): Promise<{ user: UserProfile; streak: UserStreak }> {
      return apiFetch("/api/auth/profile");
    },

    async updateProfile(updates: Partial<UserProfile>): Promise<{ user: UserProfile }> {
      return apiFetch("/api/profile", {
        method: "PUT",
        body: JSON.stringify(updates)
      });
    }
  },

  workouts: {
    async list(): Promise<WorkoutLog[]> {
      return apiFetch("/api/workouts");
    },
    async create(data: Partial<WorkoutLog>): Promise<WorkoutLog> {
      return apiFetch("/api/workouts", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    async delete(id: string): Promise<void> {
      await apiFetch(`/api/workouts/${id}`, {
        method: "DELETE"
      });
    },
    async update(id: string, data: Partial<WorkoutLog>): Promise<WorkoutLog> {
      return apiFetch(`/api/workouts/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
    }
  },

  workoutPlans: {
    async list(): Promise<WorkoutPlan[]> {
      return apiFetch("/api/workout-plans");
    },
    async generate(data: { goal: string; experience?: string; preference?: string }): Promise<WorkoutPlan> {
      return apiFetch("/api/workout-plans/generate", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    async delete(id: string): Promise<void> {
      await apiFetch(`/api/workout-plans/${id}`, {
        method: "DELETE"
      });
    },
    async update(id: string, data: Partial<WorkoutPlan>): Promise<WorkoutPlan> {
      return apiFetch(`/api/workout-plans/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
    }
  },

  foodLogs: {
    async list(): Promise<FoodLog[]> {
      return apiFetch("/api/food-logs");
    },
    async create(data: Partial<FoodLog>): Promise<FoodLog> {
      return apiFetch("/api/food-logs", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    async delete(id: string): Promise<void> {
      await apiFetch(`/api/food-logs/${id}`, {
        method: "DELETE"
      });
    },
    async update(id: string, data: Partial<FoodLog>): Promise<FoodLog> {
      return apiFetch(`/api/food-logs/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
    },
    async calculateNutrition(data: { foodName: string; quantity: number; servingSize?: string }): Promise<{ calories: number; protein: number; carbs: number; fat: number }> {
      return apiFetch("/api/nutrition/generate", {
        method: "POST",
        body: JSON.stringify(data)
      });
    }
  },

  mealPlans: {
    async list(): Promise<MealPlan[]> {
      return apiFetch("/api/meal-plans");
    },
    async generate(data: any): Promise<MealPlan> {
      return apiFetch("/api/meal-plans/generate", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    async delete(id: string): Promise<void> {
      await apiFetch(`/api/meal-plans/${id}`, {
        method: "DELETE"
      });
    },
    async update(id: string, data: Partial<MealPlan>): Promise<MealPlan> {
      return apiFetch(`/api/meal-plans/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
    }
  },

  progressPhotos: {
    async list(): Promise<ProgressPhoto[]> {
      return apiFetch("/api/progress-photos");
    },
    async upload(data: { imageBase64: string; caption?: string; weight?: number; date: string }): Promise<ProgressPhoto> {
      return apiFetch("/api/progress-photos", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    async delete(id: string): Promise<void> {
      await apiFetch(`/api/progress-photos/${id}`, {
        method: "DELETE"
      });
    },
    async update(id: string, data: any): Promise<ProgressPhoto> {
      return apiFetch(`/api/progress-photos/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
    }
  },

  measurements: {
    async list(): Promise<BodyMeasurement[]> {
      return apiFetch("/api/measurements");
    },
    async save(data: Partial<BodyMeasurement>): Promise<BodyMeasurement> {
      return apiFetch("/api/measurements", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    async delete(id: string): Promise<any> {
      return apiFetch(`/api/measurements/${id}`, {
        method: "DELETE"
      });
    }
  },

  usda: {
    async search(query: string): Promise<USDAFoodResult[]> {
      return apiFetch(`/api/usda/search?q=${encodeURIComponent(query)}`);
    }
  },

  // 🔥 TOP LEVEL POLYMORPHIC BRIDGE ALIGNMENTS FOR COMPONENTS
  async generateWorkoutPlan(data: { fitnessGoal: string; experienceLevel: string; workoutDays: number; workoutDuration: number; equipment: string[]; specialNeeds: string }): Promise<any> {
    return apiFetch("/api/workout-plans/generate", {
      method: "POST",
      body: JSON.stringify({
        goal: data.fitnessGoal,
        experience: data.experienceLevel,
        days: data.workoutDays,
        duration: data.workoutDuration,
        preference: data.equipment.join(", "),
        notes: data.specialNeeds
      })
    });
  },

  async deleteWorkoutPlan(id: string): Promise<void> {
    return apiFetch(`/api/workout-plans/${id}`, {
      method: "DELETE"
    });
  },

  async generateMealPlan(data: { dietaryPreference: string; targetCalories: number; restrictions: string }): Promise<any> {
    return apiFetch("/api/meal-plans/generate", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async chatWithFitnessCoach(data: { message: string; history: any[]; context: any }): Promise<{ response: string }> {
    return apiFetch("/api/ai-coach/chat", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async deleteMealPlan(id: string): Promise<void> {
    return apiFetch(`/api/meal-plans/${id}`, {
      method: "DELETE"
    });
  },

  async getAdminStats(): Promise<any> {
    return apiFetch("/api/admin/stats");
  },

  async addAdminExercise(data: any): Promise<any> {
    return apiFetch("/api/admin/exercises", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async addAdminFood(data: any): Promise<any> {
    return apiFetch("/api/admin/foods", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async forgotPassword(email: string): Promise<any> {
    return apiFetch("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    });
  },

  async resetPassword(data: { token: string; newPassword?: string; confirmNewPassword?: string }): Promise<any> {
    return apiFetch("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async changePassword(data: { currentPassword?: string; newPassword?: string; confirmNewPassword?: string }): Promise<any> {
    return apiFetch("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async deleteAccount(data: { password?: string }): Promise<any> {
    return apiFetch("/api/auth/delete-account", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async login(data: any): Promise<{ user: UserProfile; streak: UserStreak; token: string }> {
    return api.auth.login(data);
  },

  async register(data: any): Promise<any> {
    // Maps react components register schema to signup backend structure
    return api.auth.signup(data);
  },

  getReportURL(type: string, format: string): string {
    const token = localStorage.getItem(TOKEN_KEY) || "";
    return `/api/reports/download?type=${type}&format=${format}&token=${encodeURIComponent(token)}`;
  },

  async searchFoods(query: string): Promise<USDAFoodResult[]> {
    return api.usda.search(query);
  },

  async logFood(data: any): Promise<FoodLog> {
    return apiFetch("/api/food-logs", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async deleteFoodLog(id: string): Promise<void> {
    return apiFetch(`/api/food-logs/${id}`, {
      method: "DELETE"
    });
  },

  async calculateBurnedCycles(data: any): Promise<any> {
    return apiFetch("/api/workouts/calculate-calories", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async addWorkout(data: { name: string; category: string; duration: number; intensity: string; caloriesBurned: number; date: string; notes?: string }): Promise<any> {
    return apiFetch("/api/workouts", {
      method: "POST",
      body: JSON.stringify({
        title: data.name,
        date: data.date,
        totalDuration: data.duration,
        totalCaloriesBurned: data.caloriesBurned,
        exercises: [{
          name: data.category,
          sets: 1,
          reps: 1,
          weight: 0,
          durationMinutes: data.duration,
          caloriesBurned: data.caloriesBurned
        }]
      })
    });
  },

  async updateWorkout(id: string, data: { name: string; category: string; duration: number; intensity: string; caloriesBurned: number; date: string; notes?: string }): Promise<any> {
    return apiFetch(`/api/workouts/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: data.name,
        date: data.date,
        totalDuration: data.duration,
        totalCaloriesBurned: data.caloriesBurned,
        exercises: [{
          name: data.category,
          sets: 1,
          reps: 1,
          weight: 0,
          durationMinutes: data.duration,
          caloriesBurned: data.caloriesBurned
        }]
      })
    });
  },

  async deleteWorkout(id: string): Promise<void> {
    return apiFetch(`/api/workouts/${id}`, {
      method: "DELETE"
    });
  }
};

export function saveToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function saveUser(user: any) {
  localStorage.setItem("fittrack_user", JSON.stringify(user));
}


// -------------old 
// import {
//   UserProfile,
//   UserStreak,
//   WorkoutLog,
//   FoodLog,
//   WorkoutPlan,
//   MealPlan,
//   ProgressPhoto,
//   BodyMeasurement,
//   USDAFoodResult
// } from "../types";

// const TOKEN_KEY = "fittrack_auth_token";

// const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
//   const token = localStorage.getItem(TOKEN_KEY);
//   const headers = {
//     "Content-Type": "application/json",
//     ...(token ? { Authorization: `Bearer ${token}` } : {}),
//     ...(options.headers || {})
//   };

//   const response = await fetch(endpoint, {
//     ...options,
//     headers
//   });

//   if (!response.ok) {
//     const errorData = await response.json().catch(() => ({}));
//     throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
//   }

//   return response.json();
// };

// export const api = {
//   auth: {
//     setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
//     getToken: () => localStorage.getItem(TOKEN_KEY),
//     clearToken: () => localStorage.removeItem(TOKEN_KEY),
//     isLoggedIn: () => !!localStorage.getItem(TOKEN_KEY),

//     async signup(data: any): Promise<{ user: UserProfile; token: string }> {
//       const res = await apiFetch("/api/auth/signup", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//       this.setToken(res.token);
//       return res;
//     },

//     async login(data: any): Promise<{ user: UserProfile; streak: UserStreak; token: string }> {
//       const res = await apiFetch("/api/auth/login", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//       this.setToken(res.token);
//       return res;
//     },

//     async getProfile(): Promise<{ user: UserProfile; streak: UserStreak }> {
//       return apiFetch("/api/auth/profile");
//     },

//     async updateProfile(updates: Partial<UserProfile>): Promise<{ user: UserProfile }> {
//       return apiFetch("/api/auth/profile", {
//         method: "PUT",
//         body: JSON.stringify(updates)
//       });
//     }
//   },

//   workouts: {
//     async list(): Promise<WorkoutLog[]> {
//       return apiFetch("/api/workouts");
//     },
//     async create(data: Partial<WorkoutLog>): Promise<WorkoutLog> {
//       return apiFetch("/api/workouts", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//     },
//     async delete(id: string): Promise<void> {
//       await apiFetch(`/api/workouts/${id}`, {
//         method: "DELETE"
//       });
//     }
//   },

//   workoutPlans: {
//     async list(): Promise<WorkoutPlan[]> {
//       return apiFetch("/api/workout-plans");
//     },
//     async generate(data: { goal: string; experience?: string; preference?: string }): Promise<WorkoutPlan> {
//       return apiFetch("/api/workout-plans/generate", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//     },
//     async delete(id: string): Promise<void> {
//       await apiFetch(`/api/workout-plans/${id}`, {
//         method: "DELETE"
//       });
//     }
//   },

//   foodLogs: {
//     async list(): Promise<FoodLog[]> {
//       return apiFetch("/api/food-logs");
//     },
//     async create(data: Partial<FoodLog>): Promise<FoodLog> {
//       return apiFetch("/api/food-logs", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//     },
//     async delete(id: string): Promise<void> {
//       await apiFetch(`/api/food-logs/${id}`, {
//         method: "DELETE"
//       });
//     }
//   },

//   mealPlans: {
//     async list(): Promise<MealPlan[]> {
//       return apiFetch("/api/meal-plans");
//     },
//     async generate(data: { goal: string; calories: number; style?: string }): Promise<MealPlan> {
//       return apiFetch("/api/meal-plans/generate", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//     },
//     async delete(id: string): Promise<void> {
//       await apiFetch(`/api/meal-plans/${id}`, {
//         method: "DELETE"
//       });
//     }
//   },

//   progressPhotos: {
//     async list(): Promise<ProgressPhoto[]> {
//       return apiFetch("/api/progress-photos");
//     },
//     async upload(data: { imageBase64: string; caption?: string; weight?: number; date: string }): Promise<ProgressPhoto> {
//       return apiFetch("/api/progress-photos", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//     },
//     async delete(id: string): Promise<void> {
//       await apiFetch(`/api/progress-photos/${id}`, {
//         method: "DELETE"
//       });
//     }
//   },

//   measurements: {
//     async list(): Promise<BodyMeasurement[]> {
//       return apiFetch("/api/measurements");
//     },
//     async save(data: Partial<BodyMeasurement>): Promise<BodyMeasurement> {
//       return apiFetch("/api/measurements", {
//         method: "POST",
//         body: JSON.stringify(data)
//       });
//     }
//   },

//   usda: {
//     async search(query: string): Promise<USDAFoodResult[]> {
//       return apiFetch(`/api/usda/search?q=${encodeURIComponent(query)}`);
//     }
//   }
// };
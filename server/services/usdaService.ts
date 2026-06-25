import { DBService } from "./dbService";

export interface USDAMockFoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  servingSize?: string;
}

export class USDAService {
  private static get apiKey() {
    const key = process.env.USDA_API_KEY;
    if (!key || key === "MY_USDA_API_KEY" || key.trim() === "" || key.startsWith("your-")) {
      return null;
    }
    return key;
  }

  static async searchFoods(query: string): Promise<USDAMockFoodItem[]> {
    const key = this.apiKey;
    if (!key) {
      console.log(`USDA API: No valid key. Searching local mock database for: "${query}"`);
      return this.searchLocalMock(query);
    }

    try {
      console.log(`USDA API: Querying real FDC directory for: "${query}"`);
      // Standard search endpoint for USDA Food Data Central
      const response = await fetch(
        `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(key)}&query=${encodeURIComponent(query)}&pageSize=8`
      );

      if (!response.ok) {
        throw new Error(`USDA API response status error: ${response.status}`);
      }

      const data = (await response.json()) as any;
      if (!data.foods || data.foods.length === 0) {
        return this.searchLocalMock(query);
      }

      // Convert the first few results into user macros format
      return data.foods.map((food: any) => {
        // Search nutrients array for values
        const nutrients = food.foodNutrients || [];
        const findVal = (idOrNamePattern: string | number) => {
          const nut = nutrients.find((n: any) => {
            if (typeof idOrNamePattern === "number") return n.nutrientId === idOrNamePattern;
            return n.nutrientName?.toLowerCase().includes(idOrNamePattern.toLowerCase());
          });
          return nut ? parseFloat(nut.value || 0) : 0;
        };

        // Standard USDA Nutrient IDs: Calories (1008 or Energy), Protein (1003), Fat (1004), Carbs (1005)
        const calories = findVal(1008) || findVal("Energy") || 0;
        const protein = findVal(1003) || findVal("Protein") || 0;
        const fat = findVal(1004) || findVal("Total lipid") || findVal("Fat") || 0;
        const carbs = findVal(1005) || findVal("Carbohydrate") || findVal("Carbs") || 0;

        return {
          id: String(food.fdcId || "usda_" + Math.random().toString(36).substring(2, 7)),
          name: food.description || "Generic food item",
          calories: Math.round(calories),
          protein: Math.round(protein * 10) / 10,
          fat: Math.round(fat * 10) / 10,
          carbs: Math.round(carbs * 10) / 10,
          servingSize: food.servingSize ? `${food.servingSize} ${food.servingSizeUnit || "g"}` : "100g"
        };
      });
    } catch (err) {
      console.error("USDA Remote search failed, falling back to local dataset:", err);
      return this.searchLocalMock(query);
    }
  }

  private static async searchLocalMock(query: string): Promise<USDAMockFoodItem[]> {
    const list = await DBService.foodDatabase.find(query);
    return list.map(f => ({
      id: f.id,
      name: f.name,
      calories: f.calories,
      protein: f.protein,
      fat: f.fat,
      carbs: f.carbs,
      servingSize: "100g"
    }));
  }
}

import { supabase } from './supabase';
import { FoodLog } from '../types';

export interface FoodSearchResult {
  id:                string;
  name:              string;
  brand?:            string;
  calories_per_100g: number;
  protein_per_100g:  number;
  carbs_per_100g:    number;
  fat_per_100g:      number;
  source: 'custom' | 'recipe' | 'usda' | 'openfoodfacts';
  serving_size_g?:   number;
  barcode?:          string;
}

// ─── USDA helpers ────────────────────────────────────────────────────────────

const USDA_KEY  = process.env.EXPO_PUBLIC_USDA_API_KEY;
const USDA_BASE = 'https://api.nal.usda.gov/fdc/v1';

function parseUSDANutrients(foodNutrients: any[]): {
  calories: number; protein: number; carbs: number; fat: number;
} {
  const get = (ids: number[]) => {
    for (const id of ids) {
      const n = foodNutrients.find((n: any) => n.nutrientId === id || n.nutrient?.id === id);
      if (n) return Number(n.value ?? n.amount ?? 0);
    }
    return 0;
  };
  return {
    calories: get([1008, 2047, 2048]),
    protein:  get([1003]),
    carbs:    get([1005]),
    fat:      get([1004]),
  };
}

async function searchUSDA(query: string): Promise<FoodSearchResult[]> {
  try {
    const res = await fetch(`${USDA_BASE}/foods/search?query=${encodeURIComponent(query)}&pageSize=15&api_key=${USDA_KEY}`);
    if (!res.ok) throw new Error('USDA request failed');
    const json = await res.json();

    return (json.foods ?? []).map((f: any) => {
      const n = parseUSDANutrients(f.foodNutrients ?? []);
      return {
        id:                `usda_${f.fdcId}`,
        name:              f.description ?? 'Unknown',
        brand:             f.brandOwner ?? f.brandName,
        calories_per_100g: Math.round(n.calories),
        protein_per_100g:  Math.round(n.protein  * 10) / 10,
        carbs_per_100g:    Math.round(n.carbs    * 10) / 10,
        fat_per_100g:      Math.round(n.fat      * 10) / 10,
        source:            'usda' as const,
        serving_size_g:    f.servingSize ?? undefined,
      };
    }).filter((f: FoodSearchResult) => f.calories_per_100g > 0);
  } catch (err) {
    console.warn('USDA search failed:', err);
    return [];
  }
}

async function fetchUSDAById(fdcId: string): Promise<FoodSearchResult | null> {
  try {
    const res  = await fetch(`${USDA_BASE}/food/${fdcId}?api_key=${USDA_KEY}`);
    if (!res.ok) return null;
    const f    = await res.json();
    const n    = parseUSDANutrients(f.foodNutrients ?? []);
    return {
      id:                `usda_${f.fdcId}`,
      name:              f.description ?? 'Unknown',
      brand:             f.brandOwner ?? f.brandName,
      calories_per_100g: Math.round(n.calories),
      protein_per_100g:  Math.round(n.protein  * 10) / 10,
      carbs_per_100g:    Math.round(n.carbs    * 10) / 10,
      fat_per_100g:      Math.round(n.fat      * 10) / 10,
      source:            'usda' as const,
    };
  } catch {
    return null;
  }
}

// ─── Open Food Facts helpers (barcode) ───────────────────────────────────────

async function fetchByBarcode(barcode: string): Promise<FoodSearchResult | null> {
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
    if (!res.ok) return null;
    const json = await res.json();
    if (json.status !== 1 || !json.product) return null;

    const p  = json.product;
    const n  = p.nutriments ?? {};

    const calories = Number(n['energy-kcal_100g'] ?? n['energy_100g'] ?? 0);
    const protein  = Number(n['proteins_100g']    ?? 0);
    const carbs    = Number(n['carbohydrates_100g'] ?? 0);
    const fat      = Number(n['fat_100g']          ?? 0);

    if (!calories) return null;

    return {
      id:                `off_${barcode}`,
      name:              p.product_name ?? p.generic_name ?? 'Unknown product',
      brand:             p.brands,
      calories_per_100g: Math.round(calories),
      protein_per_100g:  Math.round(protein * 10) / 10,
      carbs_per_100g:    Math.round(carbs   * 10) / 10,
      fat_per_100g:      Math.round(fat     * 10) / 10,
      source:            'openfoodfacts' as const,
      serving_size_g:    p.serving_quantity ? Number(p.serving_quantity) : undefined,
      barcode,
    };
  } catch (err) {
    console.warn('Open Food Facts lookup failed:', err);
    return null;
  }
}

// ─── Open Food Facts text search (fallback) ──────────────────────────────────

async function searchOpenFoodFacts(query: string): Promise<FoodSearchResult[]> {
  try {
    const res  = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=8`
    );
    if (!res.ok) return [];
    const json = await res.json();

    return (json.products ?? [])
      .map((p: any) => {
        const n        = p.nutriments ?? {};
        const calories = Number(n['energy-kcal_100g'] ?? n['energy_100g'] ?? 0);
        if (!calories) return null;
        return {
          id:                `off_${p.code}`,
          name:              p.product_name ?? p.generic_name ?? 'Unknown',
          brand:             p.brands,
          calories_per_100g: Math.round(calories),
          protein_per_100g:  Math.round(Number(n['proteins_100g']      ?? 0) * 10) / 10,
          carbs_per_100g:    Math.round(Number(n['carbohydrates_100g'] ?? 0) * 10) / 10,
          fat_per_100g:      Math.round(Number(n['fat_100g']            ?? 0) * 10) / 10,
          source:            'openfoodfacts' as const,
          serving_size_g:    p.serving_quantity ? Number(p.serving_quantity) : undefined,
          barcode:           p.code,
        } as FoodSearchResult;
      })
      .filter(Boolean) as FoodSearchResult[];
  } catch {
    return [];
  }
}

// ─── Source badge label ───────────────────────────────────────────────────────

export function sourceBadge(source: FoodSearchResult['source']): string {
  switch (source) {
    case 'usda':          return 'USDA';
    case 'openfoodfacts': return 'OFF';
    case 'custom':        return 'custom';
    case 'recipe':        return 'recipe';
  }
}


// ─── Main food service ────────────────────────────────────────────────────────

export const foodService = {

  async searchFoods(query: string, userId: string): Promise<FoodSearchResult[]> {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    // 1. Custom foods + recipes (instant, local)
    const [{ data: custom }, { data: recipes }] = await Promise.all([
      supabase.from('custom_foods').select('*').eq('user_id', userId).ilike('name', `%${q}%`).limit(3),
      supabase.from('recipes').select('*').eq('user_id', userId).ilike('name', `%${q}%`).limit(3),
    ]);

    const customResults: FoodSearchResult[] = (custom ?? []).map(f => ({
      id:                f.id,
      name:              f.name,
      calories_per_100g: f.calories_per_100g,
      protein_per_100g:  f.protein_per_100g,
      carbs_per_100g:    f.carbs_per_100g,
      fat_per_100g:      f.fat_per_100g,
      serving_size_g:    f.serving_size_g,
      source:            'custom' as const,
    }));

    const recipeResults: FoodSearchResult[] = (recipes ?? []).map(r => ({
      id:                r.id,
      name:              `${r.name} (recipe)`,
      calories_per_100g: r.calories_per_100g,
      protein_per_100g:  r.protein_per_100g,
      carbs_per_100g:    r.carbs_per_100g,
      fat_per_100g:      r.fat_per_100g,
      source:            'recipe' as const,
    }));

    // 2. USDA (primary) + Open Food Facts (fallback) — run in parallel
    const [usdaResults, offResults] = await Promise.all([
      searchUSDA(query),
      searchOpenFoodFacts(query),
    ]);

    const usdaNames = new Set(usdaResults.map(f => f.name.toLowerCase()));
    const filteredOff = offResults.filter(f => !usdaNames.has(f.name.toLowerCase()));

    return [...customResults, ...recipeResults, ...usdaResults, ...filteredOff];
  },
  async lookupBarcode(barcode: string): Promise<FoodSearchResult | null> {
    return fetchByBarcode(barcode);
  },

  async logFood(params: {
    userId:     string;
    date:       string;
    food:       FoodSearchResult;
    weight_g:   number;
    meal_type:  string;
    confidence: 'high' | 'medium' | 'low';
  }): Promise<void> {
    const factor = params.weight_g / 100;
    const { error } = await supabase.from('food_logs').insert({
      user_id:            params.userId,
      date:               params.date,
      meal_type:          params.meal_type,
      food_name:          params.food.name,
      weight_g:           params.weight_g,
      calories:           Math.round(params.food.calories_per_100g * factor),
      protein_g:          Math.round(params.food.protein_per_100g  * factor * 10) / 10,
      carbs_g:            Math.round(params.food.carbs_per_100g    * factor * 10) / 10,
      fat_g:              Math.round(params.food.fat_per_100g      * factor * 10) / 10,
      logging_confidence: params.confidence,
      source:             params.food.source,
    });
    if (error) throw error;
  },

  async getTodayLogs(userId: string, date: string): Promise<FoodLog[]> {
    const { data, error } = await supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },

  async deleteLog(id: string): Promise<void> {
    const { error } = await supabase.from('food_logs').delete().eq('id', id);
    if (error) throw error;
  },

  async createCustomFood(userId: string, food: {
    name:              string;
    calories_per_100g: number;
    protein_per_100g:  number;
    carbs_per_100g:    number;
    fat_per_100g:      number;
    serving_size_g:    number;
  }): Promise<void> {
    const { error } = await supabase.from('custom_foods').insert({ user_id: userId, ...food });
    if (error) throw error;
  },

  async getCustomFoods(userId: string): Promise<FoodSearchResult[]> {
    const { data, error } = await supabase
      .from('custom_foods')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(f => ({
      id:                f.id,
      name:              f.name,
      calories_per_100g: f.calories_per_100g,
      protein_per_100g:  f.protein_per_100g,
      carbs_per_100g:    f.carbs_per_100g,
      fat_per_100g:      f.fat_per_100g,
      serving_size_g:    f.serving_size_g,
      source:            'custom' as const,
    }));
  },

  async updateCustomFood(id: string, food: {
    name:              string;
    calories_per_100g: number;
    protein_per_100g:  number;
    carbs_per_100g:    number;
    fat_per_100g:      number;
    serving_size_g:    number;
  }): Promise<void> {
    const { error } = await supabase.from('custom_foods').update(food).eq('id', id);
    if (error) throw error;
  },

  async deleteCustomFood(id: string): Promise<void> {
    const { error } = await supabase.from('custom_foods').delete().eq('id', id);
    if (error) throw error;
  },
};
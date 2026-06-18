import { supabase } from './supabase';
import { FoodLog, CustomFood } from '../types';

export interface FoodSearchResult {
  id:               string;
  name:             string;
  calories_per_100g:number;
  protein_per_100g: number;
  carbs_per_100g:   number;
  fat_per_100g:     number;
  source:           'custom' | 'database';
  serving_size_g?:  number;
}

// Hardcoded starter database — replace with API later
const FOOD_DB: Omit<FoodSearchResult, 'source'>[] = [
  { id: 'db_1',  name: 'Chicken breast (cooked)',  calories_per_100g: 165, protein_per_100g: 31,  carbs_per_100g: 0,   fat_per_100g: 3.6 },
  { id: 'db_2',  name: 'White rice (cooked)',       calories_per_100g: 130, protein_per_100g: 2.7, carbs_per_100g: 28,  fat_per_100g: 0.3 },
  { id: 'db_3',  name: 'Whole egg',                 calories_per_100g: 155, protein_per_100g: 13,  carbs_per_100g: 1.1, fat_per_100g: 11, serving_size_g: 60 },
  { id: 'db_4',  name: 'Oats (dry)',                calories_per_100g: 389, protein_per_100g: 17,  carbs_per_100g: 66,  fat_per_100g: 7 },
  { id: 'db_5',  name: 'Banana',                    calories_per_100g: 89,  protein_per_100g: 1.1, carbs_per_100g: 23,  fat_per_100g: 0.3, serving_size_g: 120 },
  { id: 'db_6',  name: 'Whole milk',                calories_per_100g: 61,  protein_per_100g: 3.2, carbs_per_100g: 4.8, fat_per_100g: 3.3 },
  { id: 'db_7',  name: 'Greek yogurt (plain)',      calories_per_100g: 59,  protein_per_100g: 10,  carbs_per_100g: 3.6, fat_per_100g: 0.4 },
  { id: 'db_8',  name: 'Peanut butter',             calories_per_100g: 588, protein_per_100g: 25,  carbs_per_100g: 20,  fat_per_100g: 50, serving_size_g: 32 },
  { id: 'db_9',  name: 'Sweet potato (cooked)',     calories_per_100g: 86,  protein_per_100g: 1.6, carbs_per_100g: 20,  fat_per_100g: 0.1 },
  { id: 'db_10', name: 'Salmon (cooked)',            calories_per_100g: 208, protein_per_100g: 20,  carbs_per_100g: 0,   fat_per_100g: 13 },
  { id: 'db_11', name: 'Broccoli (cooked)',          calories_per_100g: 35,  protein_per_100g: 2.4, carbs_per_100g: 7.2, fat_per_100g: 0.4 },
  { id: 'db_12', name: 'Brown rice (cooked)',        calories_per_100g: 123, protein_per_100g: 2.6, carbs_per_100g: 26,  fat_per_100g: 0.9 },
  { id: 'db_13', name: 'Almonds',                   calories_per_100g: 579, protein_per_100g: 21,  carbs_per_100g: 22,  fat_per_100g: 50, serving_size_g: 28 },
  { id: 'db_14', name: 'Cottage cheese (low fat)',  calories_per_100g: 72,  protein_per_100g: 12,  carbs_per_100g: 2.7, fat_per_100g: 1 },
  { id: 'db_15', name: 'Tuna (canned in water)',    calories_per_100g: 116, protein_per_100g: 26,  carbs_per_100g: 0,   fat_per_100g: 1 },
  { id: 'db_16', name: 'Olive oil',                 calories_per_100g: 884, protein_per_100g: 0,   carbs_per_100g: 0,   fat_per_100g: 100, serving_size_g: 14 },
  { id: 'db_17', name: 'Whey protein powder',       calories_per_100g: 400, protein_per_100g: 80,  carbs_per_100g: 8,   fat_per_100g: 5,  serving_size_g: 30 },
  { id: 'db_18', name: 'White bread',               calories_per_100g: 265, protein_per_100g: 9,   carbs_per_100g: 49,  fat_per_100g: 3.2, serving_size_g: 30 },
  { id: 'db_19', name: 'Apple',                     calories_per_100g: 52,  protein_per_100g: 0.3, carbs_per_100g: 14,  fat_per_100g: 0.2, serving_size_g: 182 },
  { id: 'db_20', name: 'Cheddar cheese',            calories_per_100g: 403, protein_per_100g: 25,  carbs_per_100g: 1.3, fat_per_100g: 33 },
  { id: 'db_21', name: 'Lentils (cooked)',           calories_per_100g: 116, protein_per_100g: 9,   carbs_per_100g: 20,  fat_per_100g: 0.4 },
  { id: 'db_22', name: 'Pasta (cooked)',             calories_per_100g: 158, protein_per_100g: 5.8, carbs_per_100g: 31,  fat_per_100g: 0.9 },
  { id: 'db_23', name: 'Avocado',                   calories_per_100g: 160, protein_per_100g: 2,   carbs_per_100g: 9,   fat_per_100g: 15, serving_size_g: 150 },
  { id: 'db_24', name: 'Orange juice',              calories_per_100g: 45,  protein_per_100g: 0.7, carbs_per_100g: 10,  fat_per_100g: 0.2 },
  { id: 'db_25', name: 'Black coffee',              calories_per_100g: 2,   protein_per_100g: 0.3, carbs_per_100g: 0,   fat_per_100g: 0 },
];

export const foodService = {
  async searchFoods(query: string, userId: string): Promise<FoodSearchResult[]> {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    // Search custom foods first
    const { data: custom } = await supabase
      .from('custom_foods')
      .select('*')
      .eq('user_id', userId)
      .ilike('name', `%${q}%`)
      .limit(5);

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

    // Search built-in database
    const dbResults: FoodSearchResult[] = FOOD_DB
      .filter(f => f.name.toLowerCase().includes(q))
      .slice(0, 10)
      .map(f => ({ ...f, source: 'database' as const }));

    return [...customResults, ...dbResults];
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
    name: string;
    calories_per_100g: number;
    protein_per_100g:  number;
    carbs_per_100g:    number;
    fat_per_100g:      number;
    serving_size_g:    number;
  }): Promise<void> {
    const { error } = await supabase.from('custom_foods').insert({ user_id: userId, ...food });
    if (error) throw error;
  },
};
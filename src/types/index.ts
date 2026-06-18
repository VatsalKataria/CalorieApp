export type Sex = 'male' | 'female';
export type Units = 'metric' | 'imperial';
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'athlete';
export type TrainingExperience = 'beginner' | 'intermediate' | 'advanced';
export type DietPreference = 'high_protein' | 'balanced' | 'high_carb' | 'lower_carb';
export type GoalType = 'fat_loss' | 'lean_bulk' | 'maintenance' | 'recomposition' | 'custom';
export type GoalStatus = 'active' | 'completed' | 'abandoned';
export type GoalDifficulty = 'conservative' | 'moderate' | 'aggressive';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type LoggingConfidence = 'high' | 'medium' | 'low';
export type CheckInType = 'daily' | 'weekly';

export interface Profile {
  id: string;
  name?: string;
  age?: number;
  sex?: Sex;
  height_cm?: number;
  weight_kg?: number;
  units: Units;
  activity_level?: ActivityLevel;
  training_experience?: TrainingExperience;
  diet_preference?: DietPreference;
  body_fat_pct?: number;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  type: GoalType;
  status: GoalStatus;
  goal_weight_kg?: number;
  goal_body_fat_pct?: number;
  goal_date?: string;
  weekly_target_rate?: number;
  difficulty?: GoalDifficulty;
  start_date: string;
  calorie_target?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  created_at: string;
  updated_at: string;
}

export interface WeightEntry {
  id: string;
  user_id: string;
  date: string;
  weight_kg: number;
  check_in_type: CheckInType;
  source: string;
  notes?: string;
  created_at: string;
}

export interface FoodLog {
  id: string;
  user_id: string;
  date: string;
  meal_type: MealType;
  food_name: string;
  weight_g?: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  logging_confidence: LoggingConfidence;
  source: string;
  day_complete: boolean;
  created_at: string;
}

export interface CustomFood {
  id: string;
  user_id: string;
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  serving_size_g: number;
  barcode?: string;
  created_at: string;
}

export interface Recipe {
  id: string;
  user_id: string;
  name: string;
  cooked_weight_g: number;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  is_shared: boolean;
  ingredients?: RecipeIngredient[];
  created_at: string;
  updated_at: string;
}

export interface RecipeIngredient {
  id: string;
  recipe_id: string;
  food_name: string;
  weight_g: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface CalorieAdjustment {
  id: string;
  user_id: string;
  goal_id: string;
  date: string;
  previous_calories: number;
  new_calories: number;
  change: number;
  reason: string;
  avg_weight_trend?: number;
  avg_calories_logged?: number;
  created_at: string;
}

export interface Measurement {
  id: string;
  user_id: string;
  date: string;
  waist_cm?: number;
  chest_cm?: number;
  hips_cm?: number;
  thighs_cm?: number;
  arms_cm?: number;
  neck_cm?: number;
  body_fat_pct?: number;
  water_ml?: number;
  steps?: number;
  notes?: string;
  created_at: string;
}
import { ActivityLevel, GoalType, DietPreference } from '../types';

interface CalcInput {
  age: number;
  sex: 'male' | 'female';
  height_cm: number;
  weight_kg: number;
  activity_level: ActivityLevel;
  body_fat_pct?: number;
  goal_type: GoalType;
  weekly_target_rate: number; // kg/week, negative = loss
  diet_preference: DietPreference;
}

interface MacroResult {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

interface CalcResult {
  bmr: number;
  tdee: number;
  goal_calories: number;
  conservative: MacroResult;
  moderate: MacroResult;
  aggressive: MacroResult;
  method: 'mifflin' | 'katch';
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary:         1.2,
  lightly_active:    1.375,
  moderately_active: 1.55,
  very_active:       1.725,
  athlete:           1.9,
};

function mifflinBMR(weight_kg: number, height_cm: number, age: number, sex: 'male' | 'female') {
  const base = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

function katchBMR(weight_kg: number, body_fat_pct: number) {
  const lbm = weight_kg * (1 - body_fat_pct / 100);
  return 370 + 21.6 * lbm;
}

function getMacros(calories: number, weight_kg: number, diet: DietPreference): MacroResult {
  let proteinMultiplier = 2.2; // g per kg bodyweight

  // Protein stays high across all preferences for muscle retention
  const protein_g = Math.round(weight_kg * proteinMultiplier);
  const proteinCals = protein_g * 4;
  const remaining = calories - proteinCals;

  let carbRatio: number;
  switch (diet) {
    case 'high_carb':    carbRatio = 0.65; break;
    case 'lower_carb':   carbRatio = 0.25; break;
    case 'high_protein': carbRatio = 0.40; break;
    case 'balanced':
    default:             carbRatio = 0.50; break;
  }

  const carbs_g = Math.round((remaining * carbRatio) / 4);
  const fat_g   = Math.round((remaining * (1 - carbRatio)) / 9);

  return { calories: Math.round(calories), protein_g, carbs_g, fat_g };
}

export function calculateCalories(input: CalcInput): CalcResult {
  const activityMultiplier = ACTIVITY_MULTIPLIERS[input.activity_level];

  // Choose BMR formula
  let bmr: number;
  let method: 'mifflin' | 'katch' = 'mifflin';

  if (input.body_fat_pct && input.body_fat_pct > 0) {
    bmr = katchBMR(input.weight_kg, input.body_fat_pct);
    method = 'katch';
  } else {
    bmr = mifflinBMR(input.weight_kg, input.height_cm, input.age, input.sex);
  }

  const tdee = bmr * activityMultiplier;

  // 1 kg of fat ≈ 7700 kcal
  const weeklyCalDelta = input.weekly_target_rate * 7700;
  const dailyDelta     = weeklyCalDelta / 7;
  const goal_calories  = tdee + dailyDelta;

  // Three difficulty presets
  const conservativeRate = input.goal_type === 'fat_loss' ? -0.25 : 0.15;
  const moderateRate     = input.goal_type === 'fat_loss' ? -0.5  : 0.25;
  const aggressiveRate   = input.goal_type === 'fat_loss' ? -0.75 : 0.4;

  const conservativeCals = tdee + (conservativeRate * 7700 / 7);
  const moderateCals     = tdee + (moderateRate     * 7700 / 7);
  const aggressiveCals   = tdee + (aggressiveRate   * 7700 / 7);

  return {
    bmr:           Math.round(bmr),
    tdee:          Math.round(tdee),
    goal_calories: Math.round(goal_calories),
    method,
    conservative:  getMacros(conservativeCals, input.weight_kg, input.diet_preference),
    moderate:      getMacros(moderateCals,     input.weight_kg, input.diet_preference),
    aggressive:    getMacros(aggressiveCals,   input.weight_kg, input.diet_preference),
  };
}

export function estimateGoalDate(
  current_weight: number,
  goal_weight: number,
  weekly_rate: number
): Date {
  const diff    = Math.abs(goal_weight - current_weight);
  const weeks   = diff / Math.abs(weekly_rate);
  const date    = new Date();
  date.setDate(date.getDate() + Math.round(weeks * 7));
  return date;
}
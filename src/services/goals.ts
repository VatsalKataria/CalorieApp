import { supabase } from './supabase';
import { calculateCalories } from '../utils/calorieCalculator';
import { GoalType, GoalDifficulty, ActivityLevel, DietPreference } from '../types';

export const goalsService = {
  async getActiveGoal(userId: string) {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async getLastCompletedGoal(userId: string) {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async createGoalFromProfile(userId: string, params: {
    goal_type: GoalType;
    difficulty: GoalDifficulty;
    weekly_target_rate: number;
    goal_weight_kg?: number;
  }) {
    // Pull latest profile + latest weight
    const [{ data: profile }, { data: latestWeight }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('weight_history').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(1).single(),
    ]);

    if (!profile) throw new Error('Profile not found');

    const currentWeight = latestWeight?.weight_kg ?? profile.weight_kg;

    const result = calculateCalories({
      age:                profile.age,
      sex:                profile.sex,
      height_cm:          profile.height_cm,
      weight_kg:          currentWeight,
      activity_level:     profile.activity_level as ActivityLevel,
      body_fat_pct:       profile.body_fat_pct ?? undefined,
      goal_type:          params.goal_type,
      weekly_target_rate: params.weekly_target_rate,
      diet_preference:    profile.diet_preference as DietPreference,
    });

    const plans = {
      conservative: result.conservative,
      moderate:     result.moderate,
      aggressive:   result.aggressive,
    };
    const chosen = plans[params.difficulty];

    const { data: goal, error } = await supabase.from('goals').insert({
      user_id:            userId,
      type:               params.goal_type,
      status:             'active',
      goal_weight_kg:     params.goal_weight_kg ?? null,
      weekly_target_rate: params.weekly_target_rate,
      difficulty:         params.difficulty,
      calorie_target:     chosen.calories,
      protein_g:          chosen.protein_g,
      carbs_g:            chosen.carbs_g,
      fat_g:              chosen.fat_g,
      start_date:         new Date().toISOString().split('T')[0],
    }).select().single();

    if (error) throw error;
    return goal;
  },
};
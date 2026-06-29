import { supabase } from './supabase';
import { Goal, WeightEntry, CalorieAdjustment } from '../types';

export interface PhaseReport {
  goal:              Goal;
  startWeight:       number | null;
  endWeight:         number | null;
  weightChange:      number | null;
  startBodyFat:      number | null;
  endBodyFat:        number | null;
  bodyFatChange:     number | null;
  durationDays:      number;
  weightHistory:     WeightEntry[];
  adjustments:       CalorieAdjustment[];
  totalAdjustments:  number;
  avgCaloriesLogged: number | null;
  loggedDaysCount:   number;
}

export const phaseReportService = {
  async generate(goalId: string, userId: string): Promise<PhaseReport> {
    const { data: goal, error: goalError } = await supabase
      .from('goals')
      .select('*')
      .eq('id', goalId)
      .single();
    if (goalError) throw goalError;

    const endDate = new Date().toISOString().split('T')[0];

    // Weight history across the full goal period
    const { data: weightHistory, error: weightError } = await supabase
      .from('weight_history')
      .select('*')
      .eq('user_id', userId)
      .gte('date', goal.start_date)
      .lte('date', endDate)
      .order('date', { ascending: true });
    if (weightError) throw weightError;

    // Body fat from measurements table across the same period
    const { data: measurements } = await supabase
      .from('measurements')
      .select('date, body_fat_pct')
      .eq('user_id', userId)
      .gte('date', goal.start_date)
      .lte('date', endDate)
      .not('body_fat_pct', 'is', null)
      .order('date', { ascending: true });

    // All calorie adjustments made during this goal
    const { data: adjustments, error: adjError } = await supabase
      .from('calorie_adjustments')
      .select('*')
      .eq('goal_id', goalId)
      .order('created_at', { ascending: true });
    if (adjError) throw adjError;

    // Average logged calories across the goal period (complete days only)
    const { data: logs } = await supabase
      .from('food_logs')
      .select('date, calories')
      .eq('user_id', userId)
      .gte('date', goal.start_date)
      .lte('date', endDate);

    const byDate: Record<string, number> = {};
    for (const log of logs ?? []) {
      byDate[log.date] = (byDate[log.date] ?? 0) + log.calories;
    }
    const loggedDays = Object.values(byDate);
    const avgCaloriesLogged = loggedDays.length
      ? Math.round(loggedDays.reduce((s, c) => s + c, 0) / loggedDays.length)
      : null;

    const history = weightHistory ?? [];
    const startWeight = history.length ? history[0].weight_kg : null;
    const endWeight   = history.length ? history[history.length - 1].weight_kg : null;
    const weightChange = startWeight !== null && endWeight !== null
      ? Math.round((endWeight - startWeight) * 10) / 10
      : null;

    const bfHistory = measurements ?? [];
    const startBodyFat = bfHistory.length ? bfHistory[0].body_fat_pct : (goal.goal_body_fat_pct ?? null);
    const endBodyFat   = bfHistory.length ? bfHistory[bfHistory.length - 1].body_fat_pct : null;
    const bodyFatChange = startBodyFat !== null && endBodyFat !== null
      ? Math.round((endBodyFat - startBodyFat) * 10) / 10
      : null;

    const durationDays = Math.max(
      1,
      Math.round((new Date(endDate).getTime() - new Date(goal.start_date).getTime()) / (1000 * 60 * 60 * 24))
    );

    return {
      goal,
      startWeight,
      endWeight,
      weightChange,
      startBodyFat,
      endBodyFat,
      bodyFatChange,
      durationDays,
      weightHistory: history,
      adjustments: adjustments ?? [],
      totalAdjustments: (adjustments ?? []).length,
      avgCaloriesLogged,
      loggedDaysCount: loggedDays.length,
    };
  },
};
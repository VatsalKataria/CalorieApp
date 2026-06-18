import { supabase } from './supabase';
import { weightService } from './weight';
import { WeightEntry, Goal } from '../types';

interface AdaptiveResult {
  shouldAdjust:    boolean;
  newCalories:     number;
  change:          number;
  reason:          string;
  avgWeeklyChange: number;
  weeksAnalyzed:   number;
}

export const adaptiveEngine = {
  async runForUser(userId: string): Promise<AdaptiveResult | null> {
    // Get active goal
    const { data: goal, error: goalError } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();
    if (goalError || !goal) return null;

    // Need at least 3 weeks of data
    const history = await weightService.getHistory(userId, 28);
    if (history.length < 14) return null;

    // Get average calorie intake over last 3 weeks (complete days only)
    const threeWeeksAgo = new Date();
    threeWeeksAgo.setDate(threeWeeksAgo.getDate() - 21);

    const { data: logs } = await supabase
      .from('food_logs')
      .select('date, calories, logging_confidence')
      .eq('user_id', userId)
      .gte('date', threeWeeksAgo.toISOString().split('T')[0]);

    // Group by date, weight complete days more
    const byDate: Record<string, { total: number; confidence: number }> = {};
    for (const log of logs ?? []) {
      if (!byDate[log.date]) byDate[log.date] = { total: 0, confidence: 1 };
      byDate[log.date].total += log.calories;
      if (log.logging_confidence === 'low') byDate[log.date].confidence = 0.5;
    }

    const loggedDays   = Object.values(byDate);
    const avgCalories  = loggedDays.length
      ? loggedDays.reduce((s, d) => s + d.total * d.confidence, 0) / loggedDays.length
      : goal.calorie_target;

    // Calculate avg weekly weight change over last 3 weeks
    const recent  = history.slice(-21);
    const oldest  = recent[0]?.weight_kg ?? 0;
    const newest  = recent[recent.length - 1]?.weight_kg ?? 0;
    const weeks   = recent.length / 7;
    const avgWeeklyChange = weeks > 0 ? (newest - oldest) / weeks : 0;

    const target  = goal.weekly_target_rate ?? -0.5;
    const current = goal.calorie_target ?? 2000;
    const diff    = avgWeeklyChange - target;
    const MAX_ADJUST = 150;

    let shouldAdjust = false;
    let change       = 0;
    let reason       = '';

    // Only adjust if deviation is meaningful (>0.1 kg/week off target)
    if (Math.abs(diff) < 0.1) {
      return {
        shouldAdjust: false,
        newCalories:  current,
        change:       0,
        reason:       'Progress is on track — no adjustment needed.',
        avgWeeklyChange: Math.round(avgWeeklyChange * 100) / 100,
        weeksAnalyzed: Math.round(weeks),
      };
    }

    if (goal.type === 'fat_loss') {
      if (avgWeeklyChange > target + 0.1) {
        // Losing slower than target → reduce calories
        change       = -Math.min(Math.round(Math.abs(diff) * 7700 / 7), MAX_ADJUST);
        shouldAdjust = true;
        reason       = `Your average loss was ${Math.abs(avgWeeklyChange).toFixed(2)} kg/week vs target ${Math.abs(target)} kg/week for ${Math.round(weeks)} weeks. Calories reduced to accelerate progress.`;
      } else if (avgWeeklyChange < target - 0.1) {
        // Losing faster than target → increase calories
        change       = Math.min(Math.round(Math.abs(diff) * 7700 / 7), MAX_ADJUST);
        shouldAdjust = true;
        reason       = `You're losing faster than intended (${Math.abs(avgWeeklyChange).toFixed(2)} kg/week vs target ${Math.abs(target)} kg/week). Calories increased to protect muscle.`;
      }
    } else if (goal.type === 'lean_bulk') {
      if (avgWeeklyChange < target - 0.1) {
        change       = Math.min(Math.round(Math.abs(diff) * 7700 / 7), MAX_ADJUST);
        shouldAdjust = true;
        reason       = `Gaining slower than target (${avgWeeklyChange.toFixed(2)} kg/week vs ${target} kg/week). Calories increased.`;
      } else if (avgWeeklyChange > target + 0.1) {
        change       = -Math.min(Math.round(Math.abs(diff) * 7700 / 7), MAX_ADJUST);
        shouldAdjust = true;
        reason       = `Gaining faster than target (${avgWeeklyChange.toFixed(2)} kg/week vs ${target} kg/week). Calories reduced to minimise fat gain.`;
      }
    } else if (goal.type === 'maintenance') {
      if (Math.abs(avgWeeklyChange) > 0.15) {
        change       = avgWeeklyChange > 0
          ? -Math.min(Math.round(avgWeeklyChange * 7700 / 7), MAX_ADJUST)
          :  Math.min(Math.round(Math.abs(avgWeeklyChange) * 7700 / 7), MAX_ADJUST);
        shouldAdjust = true;
        reason       = `Weight drifting ${avgWeeklyChange > 0 ? 'up' : 'down'} by ${Math.abs(avgWeeklyChange).toFixed(2)} kg/week. Calories adjusted toward true maintenance.`;
      }
    }

    const newCalories = Math.max(1200, current + change);

    // Save adjustment if needed
    if (shouldAdjust) {
      await supabase.from('calorie_adjustments').insert({
        user_id:             userId,
        goal_id:             goal.id,
        previous_calories:   current,
        new_calories:        newCalories,
        reason,
        avg_weight_trend:    Math.round(avgWeeklyChange * 100) / 100,
        avg_calories_logged: Math.round(avgCalories),
      });

      // Update goal
      await supabase
        .from('goals')
        .update({ calorie_target: newCalories })
        .eq('id', goal.id);
    }

    return {
      shouldAdjust,
      newCalories,
      change,
      reason,
      avgWeeklyChange: Math.round(avgWeeklyChange * 100) / 100,
      weeksAnalyzed:   Math.round(weeks),
    };
  },
};
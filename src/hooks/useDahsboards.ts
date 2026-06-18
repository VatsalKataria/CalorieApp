import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { dashboardService } from '../services/dashboard';
import { FoodLog, Goal, Profile, WeightEntry, CalorieAdjustment } from '../types';

interface DashboardData {
  profile:      Profile | null;
  goal:         Goal | null;
  todayLogs:    FoodLog[];
  weightHistory:WeightEntry[];
  adjustments:  CalorieAdjustment[];
  todayTotals:  { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  loading:      boolean;
  error:        string | null;
  refresh:      () => void;
}

export function useDashboard(): DashboardData {
  const [profile,       setProfile]       = useState<Profile | null>(null);
  const [goal,          setGoal]          = useState<Goal | null>(null);
  const [todayLogs,     setTodayLogs]     = useState<FoodLog[]>([]);
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);
  const [adjustments,   setAdjustments]   = useState<CalorieAdjustment[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');

      const [p, g, logs, weights, adjs] = await Promise.all([
        dashboardService.getProfile(user.id),
        dashboardService.getActiveGoal(user.id),
        dashboardService.getTodayFoodLogs(user.id, today),
        dashboardService.getWeightHistory(user.id, 7),
        dashboardService.getCalorieAdjustments(user.id, 3),
      ]);

      setProfile(p);
      setGoal(g);
      setTodayLogs(logs ?? []);
      setWeightHistory(weights ?? []);
      setAdjustments(adjs ?? []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => { load(); }, [load]);

  const todayTotals = todayLogs.reduce(
    (acc, log) => ({
      calories:  acc.calories  + log.calories,
      protein_g: acc.protein_g + log.protein_g,
      carbs_g:   acc.carbs_g   + log.carbs_g,
      fat_g:     acc.fat_g     + log.fat_g,
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  );

  return { profile, goal, todayLogs, weightHistory, adjustments, todayTotals, loading, error, refresh: load };
}
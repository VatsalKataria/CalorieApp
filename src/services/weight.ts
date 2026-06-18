import { supabase } from './supabase';
import { WeightEntry } from '../types';

export const weightService = {
  async logWeight(userId: string, weight_kg: number, date: string, type: 'daily' | 'weekly' = 'daily'): Promise<void> {
    const { error } = await supabase.from('weight_history').upsert({
      user_id:       userId,
      date,
      weight_kg,
      check_in_type: type,
      source:        'manual',
    }, { onConflict: 'user_id,date' });
    if (error) throw error;
  },

  async getHistory(userId: string, days: number = 90): Promise<WeightEntry[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const { data, error } = await supabase
      .from('weight_history')
      .select('*')
      .eq('user_id', userId)
      .gte('date', since.toISOString().split('T')[0])
      .order('date', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },

  async getLatest(userId: string): Promise<WeightEntry | null> {
    const { data, error } = await supabase
      .from('weight_history')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(1)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async deleteEntry(id: string): Promise<void> {
    const { error } = await supabase.from('weight_history').delete().eq('id', id);
    if (error) throw error;
  },

  // Calculate smoothed 7-day average trend
  getWeeklyTrend(entries: WeightEntry[]): number | null {
    if (entries.length < 7) return null;
    const recent = entries.slice(-7);
    const avg    = recent.reduce((s, e) => s + e.weight_kg, 0) / recent.length;
    const prev7  = entries.slice(-14, -7);
    if (prev7.length < 7) return null;
    const prevAvg = prev7.reduce((s, e) => s + e.weight_kg, 0) / prev7.length;
    return Math.round((avg - prevAvg) * 100) / 100;
  },

  // Rolling 7-day averages for chart smoothing
  getRollingAverages(entries: WeightEntry[]): { date: string; avg: number }[] {
    return entries.map((e, i) => {
      const window = entries.slice(Math.max(0, i - 6), i + 1);
      const avg    = window.reduce((s, w) => s + w.weight_kg, 0) / window.length;
      return { date: e.date, avg: Math.round(avg * 10) / 10 };
    });
  },
};
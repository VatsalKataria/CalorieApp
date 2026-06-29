import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, radius } from '../constants/theme';
import { Goal } from '../types';
import { useTheme } from '../hooks/useTheme';

interface Props { goal: Goal }

const GOAL_LABELS: Record<string, string> = {
  fat_loss:      '🔥 Fat loss',
  lean_bulk:     '💪 Lean bulk',
  maintenance:   '⚖️ Maintenance',
  recomposition: '🔄 Recomp',
  custom:        '🎯 Custom',
};

export default function GoalCard({ goal }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const weeksIn = Math.floor(
    (Date.now() - new Date(goal.start_date).getTime()) / (1000 * 60 * 60 * 24 * 7)
  );

  let eta = '—';
  if (goal.goal_weight_kg && goal.weekly_target_rate) {
    const remaining = Math.abs(Number(goal.goal_weight_kg));
    const weeks     = remaining / Math.abs(goal.weekly_target_rate);
    const date      = new Date();
    date.setDate(date.getDate() + weeks * 7);
    eta = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.goalType}>{GOAL_LABELS[goal.type] ?? goal.type}</Text>
        <View style={[styles.badge, { backgroundColor: colors.primary + '22' }]}>
          <Text style={styles.badgeText}>{goal.difficulty ?? 'moderate'}</Text>
        </View>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{goal.calorie_target ?? '—'}</Text>
          <Text style={styles.statLabel}>kcal target</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={styles.statVal}>{weeksIn}</Text>
          <Text style={styles.statLabel}>weeks in</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={styles.statVal} numberOfLines={1}>{eta}</Text>
          <Text style={styles.statLabel}>est. complete</Text>
        </View>
      </View>
    </View>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    card:      { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    row:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
    goalType:  { color: colors.text, fontSize: 16, fontWeight: '600' },
    badge:     { borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 2 },
    badgeText: { color: colors.primary, fontSize: 12, fontWeight: '500' },
    stats:     { flexDirection: 'row', justifyContent: 'space-between' },
    stat:      { flex: 1, alignItems: 'center' },
    statVal:   { color: colors.text, fontSize: 15, fontWeight: '700' },
    statLabel: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    divider:   { width: 1, backgroundColor: colors.border },
  });
}
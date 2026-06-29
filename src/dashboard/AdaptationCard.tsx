import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, radius } from '../constants/theme';
import { CalorieAdjustment } from '../types';
import { useTheme } from '../hooks/useTheme';

interface Props { adjustments: CalorieAdjustment[] }

export default function AdaptationCard({ adjustments }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  if (!adjustments.length) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>🧠 Adaptive engine</Text>
        <Text style={styles.empty}>
          Keep logging consistently. After a few weeks, the engine will begin adapting your targets based on your real progress.
        </Text>
      </View>
    );
  }

  const latest = adjustments[0];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>🧠 Last adjustment</Text>
      <View style={styles.changeRow}>
        <Text style={styles.oldCal}>{latest.previous_calories} kcal</Text>
        <Text style={styles.arrow}> → </Text>
        <Text style={[styles.newCal, { color: latest.change < 0 ? colors.danger : colors.success }]}>
          {latest.new_calories} kcal
        </Text>
        <Text style={[styles.delta, { color: latest.change < 0 ? colors.danger : colors.success }]}>
          ({latest.change > 0 ? '+' : ''}{latest.change})
        </Text>
      </View>
      <Text style={styles.reason}>"{latest.reason}"</Text>
      <Text style={styles.date}>{new Date(latest.created_at).toLocaleDateString()}</Text>
    </View>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    card:      { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    title:     { color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: spacing.sm },
    empty:     { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
    changeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs },
    oldCal:    { color: colors.textMuted, fontSize: 15 },
    arrow:     { color: colors.textMuted, fontSize: 15 },
    newCal:    { fontSize: 15, fontWeight: '700' },
    delta:     { fontSize: 13, marginLeft: 4 },
    reason:    { color: colors.textMuted, fontSize: 13, fontStyle: 'italic', lineHeight: 18 },
    date:      { color: colors.textDim, fontSize: 11, marginTop: spacing.xs },
  });
}
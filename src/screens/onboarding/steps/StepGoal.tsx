import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { colors, spacing, radius } from '../../../constants/theme';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { GoalType } from '../../../types';
import { useTheme } from '../../../hooks/useTheme';

const GOALS: { type: GoalType; emoji: string; title: string; desc: string }[] = [
  { type: 'fat_loss',      emoji: '🔥', title: 'Fat loss',    desc: 'Lose body fat while preserving muscle' },
  { type: 'lean_bulk',     emoji: '💪', title: 'Lean bulk',   desc: 'Build muscle with minimal fat gain' },
  { type: 'maintenance',   emoji: '⚖️', title: 'Maintain',    desc: 'Stay at current weight and composition' },
  { type: 'recomposition', emoji: '🔄', title: 'Recomp',      desc: 'Lose fat and build muscle simultaneously' },
  { type: 'custom',        emoji: '🎯', title: 'Custom',       desc: 'Set your own targets' },
];

const RATES: { label: string; value: string; desc: string }[] = [
  { label: 'Slow',     value: '-0.25', desc: '−0.25 kg/week — easier to maintain' },
  { label: 'Moderate', value: '-0.5',  desc: '−0.5 kg/week — recommended' },
  { label: 'Fast',     value: '-0.75', desc: '−0.75 kg/week — more aggressive' },
];

export default function StepGoal({ onNext }: { onNext: () => void }) {
    const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { data, setField } = useOnboardingStore();
  const isFatLoss = data.goal_type === 'fat_loss';
  const isBulk    = data.goal_type === 'lean_bulk';

  const validate = () => {
    if (!data.goal_type) return Alert.alert('Required', 'Please select a goal');
    onNext();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>What's your goal?</Text>
      {GOALS.map(g => (
        <TouchableOpacity
          key={g.type}
          style={[styles.card, data.goal_type === g.type && styles.cardActive]}
          onPress={() => setField('goal_type', g.type)}
        >
          <Text style={styles.emoji}>{g.emoji}</Text>
          <View style={styles.cardText}>
            <Text style={[styles.cardTitle, data.goal_type === g.type && styles.activeText]}>{g.title}</Text>
            <Text style={styles.cardDesc}>{g.desc}</Text>
          </View>
        </TouchableOpacity>
      ))}

      {(isFatLoss || isBulk) && (
        <>
          <Text style={[styles.label, { marginTop: spacing.lg }]}>
            {isFatLoss ? 'Loss rate' : 'Gain rate'}
          </Text>
          {RATES.map(r => {
            const val = isBulk ? String(Math.abs(Number(r.value))) : r.value;
            return (
              <TouchableOpacity
                key={r.value}
                style={[styles.rateCard, data.weekly_target_rate === val && styles.cardActive]}
                onPress={() => setField('weekly_target_rate', val)}
              >
                <Text style={[styles.rateLabel, data.weekly_target_rate === val && styles.activeText]}>{r.label}</Text>
                <Text style={styles.cardDesc}>
                  {isBulk ? r.desc.replace('−', '+') : r.desc}
                </Text>
              </TouchableOpacity>
            );
          })}
        </>
      )}

      <TouchableOpacity style={styles.nextBtn} onPress={validate}>
        <Text style={styles.nextBtnText}>Continue →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function makeStyles(colors: any) {
    return StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  label:     { color: colors.textMuted, fontSize: 13 },
  card:      { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: spacing.md },
  cardActive:{ borderColor: colors.primary, backgroundColor: '#6C63FF22' },
  emoji:     { fontSize: 24 },
  cardText:  { flex: 1 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: '500' },
  activeText:{ color: colors.primary },
  cardDesc:  { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  rateCard:  { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  rateLabel: { color: colors.text, fontSize: 14, fontWeight: '500' },
  nextBtn:   { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  nextBtnText:{ color: '#fff', fontWeight: '600', fontSize: 16 },
});
}
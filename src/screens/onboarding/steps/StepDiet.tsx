import React from 'react';
import { Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { colors, spacing, radius } from '../../../constants/theme';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { DietPreference } from '../../../types';
import { useTheme } from '../../../hooks/useTheme';

const DIETS: { value: DietPreference; emoji: string; title: string; desc: string }[] = [
  { value: 'high_protein', emoji: '🥩', title: 'High protein',       desc: 'Prioritises satiety and muscle retention' },
  { value: 'balanced',     emoji: '🥗', title: 'Balanced',           desc: 'General healthy eating split' },
  { value: 'high_carb',    emoji: '🍚', title: 'High carb',          desc: 'Best for endurance and performance' },
  { value: 'lower_carb',   emoji: '🥑', title: 'Lower carb',         desc: 'Preference-based, some find it easier' },
];

export default function StepDiet({ onNext }: { onNext: () => void }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { data, setField } = useOnboardingStore();

  const validate = () => {
    if (!data.diet_preference) return Alert.alert('Required', 'Please select a diet preference');
    onNext();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.hint}>
        Calories are the primary driver. Macros support your adherence and performance — pick what suits your lifestyle.
      </Text>

      {DIETS.map(d => (
        <TouchableOpacity
          key={d.value}
          style={[styles.card, data.diet_preference === d.value && styles.cardActive]}
          onPress={() => setField('diet_preference', d.value)}
        >
          <Text style={styles.emoji}>{d.emoji}</Text>
          <Text style={[styles.cardTitle, data.diet_preference === d.value && styles.activeText]}>{d.title}</Text>
          <Text style={styles.cardDesc}>{d.desc}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity style={styles.nextBtn} onPress={validate}>
        <Text style={styles.nextBtnText}>See your plan →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function makeStyles(colors: any) {
    return StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  hint:      { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginBottom: spacing.sm },
  card:      { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: spacing.md },
  cardActive:{ borderColor: colors.primary, backgroundColor: '#6C63FF22' },
  emoji:     { fontSize: 22 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: '500', flex: 1 },
  activeText:{ color: colors.primary },
  cardDesc:  { color: colors.textMuted, fontSize: 12, flex: 2 },
  nextBtn:   { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  nextBtnText:{ color: '#fff', fontWeight: '600', fontSize: 16 },
});
}
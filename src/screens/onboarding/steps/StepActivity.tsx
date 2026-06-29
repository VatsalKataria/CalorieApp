import React from 'react';
import { Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { colors, spacing, radius } from '../../../constants/theme';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { ActivityLevel, TrainingExperience } from '../../../types';
import { useTheme } from '../../../hooks/useTheme';

const ACTIVITIES: { value: ActivityLevel; emoji: string; title: string; desc: string }[] = [
  { value: 'sedentary',         emoji: '🪑', title: 'Sedentary',        desc: 'Desk job, little or no exercise' },
  { value: 'lightly_active',    emoji: '🚶', title: 'Lightly active',   desc: 'Light exercise 1–3 days/week' },
  { value: 'moderately_active', emoji: '🏃', title: 'Moderately active',desc: 'Moderate exercise 3–5 days/week' },
  { value: 'very_active',       emoji: '⚡', title: 'Very active',      desc: 'Hard exercise 6–7 days/week' },
  { value: 'athlete',           emoji: '🏋️', title: 'Athlete',          desc: 'Very hard exercise, physical job' },
];

const EXPERIENCE: { value: TrainingExperience; title: string; desc: string }[] = [
  { value: 'beginner',     title: 'Beginner',     desc: 'Less than 1 year of consistent training' },
  { value: 'intermediate', title: 'Intermediate', desc: '1–3 years of consistent training' },
  { value: 'advanced',     title: 'Advanced',     desc: '3+ years of consistent training' },
];

export default function StepActivity({ onNext }: { onNext: () => void }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { data, setField } = useOnboardingStore();

  const validate = () => {
    if (!data.activity_level)       return Alert.alert('Required', 'Please select your activity level');
    if (!data.training_experience)  return Alert.alert('Required', 'Please select your training experience');
    onNext();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Activity level</Text>
      {ACTIVITIES.map(a => (
        <TouchableOpacity
          key={a.value}
          style={[styles.card, data.activity_level === a.value && styles.cardActive]}
          onPress={() => setField('activity_level', a.value)}
        >
          <Text style={styles.emoji}>{a.emoji}</Text>
          <Text style={[styles.cardTitle, data.activity_level === a.value && styles.activeText]}>{a.title}</Text>
          <Text style={styles.cardDesc} numberOfLines={1}>{a.desc}</Text>
        </TouchableOpacity>
      ))}

      <Text style={[styles.label, { marginTop: spacing.lg }]}>Training experience</Text>
      {EXPERIENCE.map(e => (
        <TouchableOpacity
          key={e.value}
          style={[styles.expCard, data.training_experience === e.value && styles.cardActive]}
          onPress={() => setField('training_experience', e.value)}
        >
          <Text style={[styles.cardTitle, data.training_experience === e.value && styles.activeText]}>{e.title}</Text>
          <Text style={styles.cardDesc}>{e.desc}</Text>
        </TouchableOpacity>
      ))}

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
  emoji:     { fontSize: 20 },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: '500', flex: 1 },
  activeText:{ color: colors.primary },
  cardDesc:  { color: colors.textMuted, fontSize: 12, flex: 2 },
  expCard:   { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  nextBtn:   { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  nextBtnText:{ color: '#fff', fontWeight: '600', fontSize: 16 },
});
}
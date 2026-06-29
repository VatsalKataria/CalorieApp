import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { spacing, radius } from '../../../constants/theme';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { useTheme } from '../../../hooks/useTheme';

const BF_RANGES = [
  { label: 'Essential (5–10%)',  value: '7',  desc: 'Very lean, visible abs' },
  { label: 'Athletic (11–17%)', value: '14', desc: 'Some definition' },
  { label: 'Fitness (18–24%)',  value: '21', desc: 'Average healthy range' },
  { label: 'Average (25–31%)',  value: '28', desc: 'Soft, little definition' },
  { label: 'Above avg (32%+)',  value: '35', desc: 'Higher body fat' },
];

export default function StepBody({ onNext }: { onNext: () => void }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  
  const { data, setField } = useOnboardingStore();

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.hint}>
        Body fat % gives us a more accurate calorie estimate. You can skip this if unsure.
      </Text>

      <Text style={styles.label}>Visual estimate</Text>
      {BF_RANGES.map(r => (
        <TouchableOpacity
          key={r.value}
          style={[styles.card, data.body_fat_pct === r.value && styles.cardActive]}
          onPress={() => setField('body_fat_pct', r.value)}
        >
          <Text style={[styles.cardTitle, data.body_fat_pct === r.value && styles.activeText]}>{r.label}</Text>
          <Text style={styles.cardDesc}>{r.desc}</Text>
        </TouchableOpacity>
      ))}

      <Text style={styles.label}>Or enter exact %</Text>
      <TextInput
        style={styles.input}
        value={data.body_fat_pct}
        onChangeText={v => setField('body_fat_pct', v)}
        placeholder="e.g. 18"
        placeholderTextColor={colors.textDim}
        keyboardType="numeric"
      />

      <TouchableOpacity style={styles.nextBtn} onPress={onNext}>
        <Text style={styles.nextBtnText}>Continue →</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onNext} style={styles.skipBtn}>
        <Text style={styles.skipText}>Skip for now</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}


function makeStyles(colors: any) {
    return StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  hint:      { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginBottom: spacing.sm },
  label:     { color: colors.textMuted, fontSize: 13, marginTop: spacing.sm },
  card:      { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  cardActive:{ borderColor: colors.primary, backgroundColor: '#6C63FF22' },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: '500' },
  activeText:{ color: colors.primary },
  cardDesc:  { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  input:     { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 15 },
  nextBtn:   { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  nextBtnText:{ color: '#fff', fontWeight: '600', fontSize: 16 },
  skipBtn:   { alignItems: 'center', padding: spacing.sm },
  skipText:  { color: colors.textMuted, fontSize: 14 },
});
}
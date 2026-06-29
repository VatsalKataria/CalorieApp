import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { colors, spacing, radius } from '../../../constants/theme';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { calculateCalories } from '../../../utils/calorieCalculator';
import { supabase } from '../../../services/supabase';
import { GoalDifficulty, GoalType, ActivityLevel } from '../../../types';
import { useTheme } from '../../../hooks/useTheme';

interface Props { onComplete?: () => void; }

export default function StepResults({ onComplete }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { data, reset } = useOnboardingStore();
  const [selected, setSelected]   = useState<GoalDifficulty>('moderate');
  const [saving, setSaving]       = useState(false);

  const result = calculateCalories({
    age:                Number(data.age),
    sex:                data.sex as 'male' | 'female',
    height_cm:          Number(data.height_cm),
    weight_kg:          Number(data.weight_kg),
    activity_level:     data.activity_level as ActivityLevel,
    body_fat_pct:       data.body_fat_pct ? Number(data.body_fat_pct) : undefined,
    goal_type:          (data.goal_type || 'maintenance') as GoalType,
    weekly_target_rate: Number(data.weekly_target_rate || -0.5),
    diet_preference:    data.diet_preference as any,
  });

  const plans = {
    conservative: result.conservative,
    moderate:     result.moderate,
    aggressive:   result.aggressive,
  };

  const chosen = plans[selected];

  const handleSave = async () => {
    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');

      // Save profile
      const { error: profileError } = await supabase.from('profiles').upsert({
        id:                  user.id,
        name:                data.name,
        age:                 Number(data.age),
        sex:                 data.sex,
        height_cm:           Number(data.height_cm),
        weight_kg:           Number(data.weight_kg),
        activity_level:      data.activity_level,
        training_experience: data.training_experience,
        diet_preference:     data.diet_preference,
        body_fat_pct:        data.body_fat_pct ? Number(data.body_fat_pct) : null,
        units:               'metric',
      });
      if (profileError) throw profileError;

      // Save initial weight
      const { error: weightError } = await supabase.from('weight_history').insert({
        user_id:        user.id,
        date:           new Date().toISOString().split('T')[0],
        weight_kg:      Number(data.weight_kg),
        check_in_type:  'weekly',
        source:         'manual',
      });
      if (weightError && weightError.code !== '23505') throw weightError;

      // Save goal
      const { error: goalError } = await supabase.from('goals').insert({
        user_id:            user.id,
        type:               data.goal_type,
        status:             'active',
        goal_weight_kg:     data.goal_weight_kg ? Number(data.goal_weight_kg) : null,
        weekly_target_rate: Number(data.weekly_target_rate || -0.5),
        difficulty:         selected,
        calorie_target:     chosen.calories,
        protein_g:          chosen.protein_g,
        carbs_g:            chosen.carbs_g,
        fat_g:              chosen.fat_g,
        start_date:         new Date().toISOString().split('T')[0],
      });
      if (goalError) throw goalError;

      reset();
      onComplete?.();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{result.bmr}</Text>
          <Text style={styles.statLabel}>BMR</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{result.tdee}</Text>
          <Text style={styles.statLabel}>Maintenance</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{chosen.calories}</Text>
          <Text style={styles.statLabel}>Your target</Text>
        </View>
      </View>

      <Text style={styles.methodNote}>
        Calculated using {result.method === 'katch' ? 'Katch-McArdle (body fat)' : 'Mifflin-St Jeor'} formula
      </Text>

      <Text style={styles.sectionTitle}>Choose your approach</Text>

      {(['conservative', 'moderate', 'aggressive'] as GoalDifficulty[]).map(d => (
        <TouchableOpacity
          key={d}
          style={[styles.planCard, selected === d && styles.planCardActive]}
          onPress={() => setSelected(d)}
        >
          <View style={styles.planHeader}>
            <Text style={[styles.planTitle, selected === d && styles.activeText]}>
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </Text>
            <Text style={[styles.planCals, selected === d && styles.activeText]}>
              {plans[d].calories} kcal
            </Text>
          </View>
          <View style={styles.macroRow}>
            <Text style={styles.macro}>P: {plans[d].protein_g}g</Text>
            <Text style={styles.macro}>C: {plans[d].carbs_g}g</Text>
            <Text style={styles.macro}>F: {plans[d].fat_g}g</Text>
          </View>
        </TouchableOpacity>
      ))}

      <Text style={styles.adaptNote}>
        🧠 These are starting estimates. The app will adapt your targets over the coming weeks based on your real weight trend.
      </Text>

      <TouchableOpacity
        style={[styles.saveBtn, saving && styles.disabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.saveBtnText}>Start my journey 🚀</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

function makeStyles(colors: any) {
    return StyleSheet.create({
  container:     { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  statsRow:      { flexDirection: 'row', gap: spacing.sm },
  stat:          { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  statValue:     { color: colors.text, fontSize: 22, fontWeight: '700' },
  statLabel:     { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  methodNote:    { color: colors.textDim, fontSize: 11, textAlign: 'center' },
  sectionTitle:  { color: colors.text, fontSize: 16, fontWeight: '600', marginTop: spacing.sm },
  planCard:      { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  planCardActive:{ borderColor: colors.primary, backgroundColor: '#6C63FF22' },
  planHeader:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  planTitle:     { color: colors.text, fontSize: 15, fontWeight: '600' },
  planCals:      { color: colors.text, fontSize: 15, fontWeight: '700' },
  activeText:    { color: colors.primary },
  macroRow:      { flexDirection: 'row', gap: spacing.md },
  macro:         { color: colors.textMuted, fontSize: 13 },
  adaptNote:     { color: colors.textMuted, fontSize: 13, lineHeight: 20, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  saveBtn:       { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  saveBtnText:   { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled:      { opacity: 0.6 },
});
}
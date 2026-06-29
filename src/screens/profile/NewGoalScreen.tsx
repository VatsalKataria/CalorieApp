import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Alert, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { goalsService } from '../../services/goals';
import { supabase } from '../../services/supabase';
import { GoalType, GoalDifficulty, ActivityLevel, DietPreference } from '../../types';

interface Props { navigation: any; }

const GOALS: { type: GoalType; emoji: string; title: string; desc: string }[] = [
  { type: 'fat_loss',      emoji: '🔥', title: 'Fat loss',    desc: 'Lose body fat while preserving muscle' },
  { type: 'lean_bulk',     emoji: '💪', title: 'Lean bulk',   desc: 'Build muscle with minimal fat gain' },
  { type: 'maintenance',   emoji: '⚖️', title: 'Maintain',    desc: 'Stay at current weight and composition' },
  { type: 'recomposition', emoji: '🔄', title: 'Recomp',      desc: 'Lose fat and build muscle simultaneously' },
];

const RATES = [
  { label: 'Slow',     value: 0.25 },
  { label: 'Moderate', value: 0.5  },
  { label: 'Fast',     value: 0.75 },
];

const ACTIVITIES: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary',         label: 'Sedentary' },
  { value: 'lightly_active',    label: 'Lightly active' },
  { value: 'moderately_active', label: 'Moderately active' },
  { value: 'very_active',       label: 'Very active' },
  { value: 'athlete',           label: 'Athlete' },
];

const DIETS: { value: DietPreference; label: string }[] = [
  { value: 'high_protein', label: 'High protein' },
  { value: 'balanced',     label: 'Balanced' },
  { value: 'high_carb',    label: 'High carb' },
  { value: 'lower_carb',   label: 'Lower carb' },
];

export default function NewGoalScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const [loading,     setLoading]     = useState(true);
  const [saving,       setSaving]      = useState(false);
  const [userId,       setUserId]      = useState('');

  // Pre-filled from profile, but editable
  const [currentWeight, setCurrentWeight] = useState('');
  const [bodyFat,        setBodyFat]       = useState('');
  const [activityLevel,  setActivityLevel] = useState<ActivityLevel | ''>('');
  const [dietPref,       setDietPref]      = useState<DietPreference | ''>('');

  const [goalType,    setGoalType]    = useState<GoalType | ''>('');
  const [goalWeight,  setGoalWeight]  = useState('');
  const [rate,         setRate]        = useState(0.5);
  const [difficulty,   setDifficulty]  = useState<GoalDifficulty>('moderate');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      const [{ data: profile }, { data: latestWeight }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('weight_history').select('*').eq('user_id', user.id).order('date', { ascending: false }).limit(1).maybeSingle(),
      ]);

      if (profile) {
        setActivityLevel(profile.activity_level ?? '');
        setDietPref(profile.diet_preference ?? '');
        setBodyFat(profile.body_fat_pct ? String(profile.body_fat_pct) : '');
      }
      setCurrentWeight(latestWeight?.weight_kg ? String(latestWeight.weight_kg) : (profile?.weight_kg ? String(profile.weight_kg) : ''));
      setLoading(false);
    })();
  }, []);

  const isFatLoss = goalType === 'fat_loss';
  const isBulk    = goalType === 'lean_bulk';

  const validate = (): boolean => {
    if (!goalType)                              { Alert.alert('Required', 'Select a goal type'); return false; }
    if (!activityLevel)                          { Alert.alert('Required', 'Select your current activity level'); return false; }
    if (!dietPref)                               { Alert.alert('Required', 'Select a diet preference'); return false; }
    if (!currentWeight || Number(currentWeight) <= 0) { Alert.alert('Required', 'Enter your current weight'); return false; }
    return true;
  };

  const handleCreate = async () => {
    if (!validate()) return;
    try {
      setSaving(true);

      // Update profile with refreshed info before creating the goal
      await supabase.from('profiles').update({
        weight_kg:       Number(currentWeight),
        body_fat_pct:    bodyFat ? Number(bodyFat) : null,
        activity_level:  activityLevel,
        diet_preference: dietPref,
      }).eq('id', userId);

      // Log this as a fresh weight entry too, so the new goal starts with accurate trend data
      const today = new Date().toISOString().split('T')[0];
      await supabase.from('weight_history').upsert({
        user_id:       userId,
        date:          today,
        weight_kg:      Number(currentWeight),
        check_in_type: 'weekly',
        source:        'manual',
      }, { onConflict: 'user_id,date' });

      const weeklyRate = goalType === 'fat_loss' ? -rate : goalType === 'lean_bulk' ? rate : 0;

      await goalsService.createGoalFromProfile(userId, {
        goal_type:          goalType as GoalType,
        difficulty,
        weekly_target_rate: weeklyRate,
        goal_weight_kg:     goalWeight ? Number(goalWeight) : undefined,
      });

      Alert.alert('New goal started! 🎯', undefined, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color={colors.textMuted} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Start new goal</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.hint}>
          Let's check what's changed since your last goal, then set up your next phase.
        </Text>

        {/* Updated stats */}
        <Text style={styles.sectionTitle}>Current stats</Text>
        <Text style={styles.label}>Current weight (kg)</Text>
        <TextInput
          style={styles.input}
          value={currentWeight}
          onChangeText={setCurrentWeight}
          keyboardType="numeric"
          placeholder="e.g. 78"
          placeholderTextColor={colors.textDim}
        />

        <Text style={styles.label}>Body fat % (optional)</Text>
        <TextInput
          style={styles.input}
          value={bodyFat}
          onChangeText={setBodyFat}
          keyboardType="numeric"
          placeholder="e.g. 18"
          placeholderTextColor={colors.textDim}
        />

        <Text style={styles.label}>Activity level</Text>
        <View style={styles.chipRow}>
          {ACTIVITIES.map(a => (
            <TouchableOpacity
              key={a.value}
              style={[styles.chip, activityLevel === a.value && styles.chipActive]}
              onPress={() => setActivityLevel(a.value)}
            >
              <Text style={[styles.chipText, activityLevel === a.value && styles.activeText]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Diet preference</Text>
        <View style={styles.chipRow}>
          {DIETS.map(d => (
            <TouchableOpacity
              key={d.value}
              style={[styles.chip, dietPref === d.value && styles.chipActive]}
              onPress={() => setDietPref(d.value)}
            >
              <Text style={[styles.chipText, dietPref === d.value && styles.activeText]}>{d.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Goal type */}
        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>What's your next goal?</Text>
        {GOALS.map(g => (
          <TouchableOpacity
            key={g.type}
            style={[styles.card, goalType === g.type && styles.cardActive]}
            onPress={() => setGoalType(g.type)}
          >
            <Text style={styles.emoji}>{g.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, goalType === g.type && styles.activeText]}>{g.title}</Text>
              <Text style={styles.cardDesc}>{g.desc}</Text>
            </View>
          </TouchableOpacity>
        ))}

        {(isFatLoss || isBulk) && (
          <>
            <Text style={styles.label}>Goal weight (kg, optional)</Text>
            <TextInput
              style={styles.input}
              value={goalWeight}
              onChangeText={setGoalWeight}
              keyboardType="numeric"
              placeholder={isFatLoss ? 'e.g. 72' : 'e.g. 85'}
              placeholderTextColor={colors.textDim}
            />

            <Text style={[styles.label, { marginTop: spacing.sm }]}>
              {isFatLoss ? 'Loss rate' : 'Gain rate'} (kg/week)
            </Text>
            <View style={styles.rateRow}>
              {RATES.map(r => (
                <TouchableOpacity
                  key={r.value}
                  style={[styles.rateBtn, rate === r.value && styles.cardActive]}
                  onPress={() => setRate(r.value)}
                >
                  <Text style={[styles.rateText, rate === r.value && styles.activeText]}>{r.label}</Text>
                  <Text style={styles.rateSub}>{r.value} kg</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <Text style={[styles.label, { marginTop: spacing.lg }]}>Approach</Text>
        <View style={styles.rateRow}>
          {(['conservative', 'moderate', 'aggressive'] as GoalDifficulty[]).map(d => (
            <TouchableOpacity
              key={d}
              style={[styles.rateBtn, difficulty === d && styles.cardActive]}
              onPress={() => setDifficulty(d)}
            >
              <Text style={[styles.rateText, difficulty === d && styles.activeText]}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.disabled]}
          onPress={handleCreate}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>Start this goal</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    safe:        { flex: 1, backgroundColor: colors.bg },
    center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
    headerTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
    container:   { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
    hint:        { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginBottom: spacing.sm },
    sectionTitle:{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: spacing.sm },
    label:       { color: colors.textMuted, fontSize: 13, marginTop: spacing.sm },
    input:       { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 15 },
    chipRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    chip:        { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 6 },
    chipActive:  { borderColor: colors.primary, backgroundColor: colors.primary + '22' },
    chipText:    { color: colors.textMuted, fontSize: 12 },
    card:        { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: spacing.md, marginTop: spacing.xs },
    cardActive:  { borderColor: colors.primary, backgroundColor: colors.primary + '22' },
    emoji:       { fontSize: 22 },
    cardTitle:   { color: colors.text, fontSize: 15, fontWeight: '500' },
    activeText:  { color: colors.primary },
    cardDesc:    { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    rateRow:     { flexDirection: 'row', gap: spacing.sm },
    rateBtn:     { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center' },
    rateText:    { color: colors.text, fontSize: 13, fontWeight: '600' },
    rateSub:     { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    saveBtn:     { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.xl },
    saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    disabled:    { opacity: 0.6 },
  });
}
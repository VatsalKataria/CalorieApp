import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { authService } from '../../services/auth';
import { Profile, Goal } from '../../types';

const ACTIVITY_LABELS: Record<string, string> = {
  sedentary:         'Sedentary',
  lightly_active:    'Lightly active',
  moderately_active: 'Moderately active',
  very_active:       'Very active',
  athlete:           'Athlete',
};

const DIET_LABELS: Record<string, string> = {
  high_protein: 'High protein',
  balanced:     'Balanced',
  high_carb:    'High carb',
  lower_carb:   'Lower carb',
};

const GOAL_LABELS: Record<string, string> = {
  fat_loss:      '🔥 Fat loss',
  lean_bulk:     '💪 Lean bulk',
  maintenance:   '⚖️ Maintenance',
  recomposition: '🔄 Recomp',
  custom:        '🎯 Custom',
};

export default function ProfileScreen() {
  const [profile,   setProfile]   = useState<Profile | null>(null);
  const [goal,      setGoal]      = useState<Goal | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [editing,   setEditing]   = useState(false);
  const [signingOut,setSigningOut]= useState(false);

  // Editable fields
  const [name,      setName]      = useState('');
  const [age,       setAge]       = useState('');
  const [height,    setHeight]    = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: p }, { data: g }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('goals').select('*').eq('user_id', user.id).eq('status', 'active').single(),
      ]);

      if (p) {
        setProfile(p);
        setName(p.name ?? '');
        setAge(p.age ? String(p.age) : '');
        setHeight(p.height_cm ? String(p.height_cm) : '');
      }
      if (g) setGoal(g);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from('profiles').update({
        name:      name.trim(),
        age:       age ? Number(age) : null,
        height_cm: height ? Number(height) : null,
      }).eq('id', user.id);
      if (error) throw error;
      setEditing(false);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          try {
            setSigningOut(true);
            await authService.signOut();
          } catch (err: any) {
            Alert.alert('Error', err.message);
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This will permanently delete your account and all data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => Alert.alert(
            'Are you sure?',
            'All your logs, goals, and progress will be deleted forever.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Yes, delete everything',
                style: 'destructive',
                onPress: async () => {
                  try {
                    const { data: { user } } = await supabase.auth.getUser();
                    if (!user) return;
                    // Delete profile (cascades to all tables via FK)
                    await supabase.from('profiles').delete().eq('id', user.id);
                    await authService.signOut();
                  } catch (err: any) {
                    Alert.alert('Error', err.message);
                  }
                },
              },
            ]
          ),
        },
      ]
    );
  };

  const handleCompleteGoal = async () => {
    if (!goal) return;
    Alert.alert('Complete goal', 'Mark your current goal as completed?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          await supabase.from('goals').update({ status: 'completed' }).eq('id', goal.id);
          await load();
          Alert.alert('🎉 Goal completed!', 'Start a new goal from the onboarding flow or set one up manually.');
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingCenter}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile?.name?.charAt(0).toUpperCase() ?? '?'}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.profileName}>{profile?.name ?? 'Your profile'}</Text>
            <Text style={styles.profileEmail}>{/* email shown below */}</Text>
          </View>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => editing ? handleSave() : setEditing(true)}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator size="small" color={colors.primary} />
              : <Text style={styles.editBtnText}>{editing ? 'Save' : 'Edit'}</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Profile info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal info</Text>

          <Row label="Name">
            {editing
              ? <TextInput style={styles.inlineInput} value={name} onChangeText={setName} />
              : <Text style={styles.rowValue}>{profile?.name ?? '—'}</Text>
            }
          </Row>

          <Row label="Age">
            {editing
              ? <TextInput style={styles.inlineInput} value={age} onChangeText={setAge} keyboardType="numeric" />
              : <Text style={styles.rowValue}>{profile?.age ? `${profile.age} years` : '—'}</Text>
            }
          </Row>

          <Row label="Sex">
            <Text style={styles.rowValue}>{profile?.sex ?? '—'}</Text>
          </Row>

          <Row label="Height">
            {editing
              ? <TextInput style={styles.inlineInput} value={height} onChangeText={setHeight} keyboardType="numeric" />
              : <Text style={styles.rowValue}>{profile?.height_cm ? `${profile.height_cm} cm` : '—'}</Text>
            }
          </Row>

          <Row label="Activity">
            <Text style={styles.rowValue}>{ACTIVITY_LABELS[profile?.activity_level ?? ''] ?? '—'}</Text>
          </Row>

          <Row label="Diet">
            <Text style={styles.rowValue}>{DIET_LABELS[profile?.diet_preference ?? ''] ?? '—'}</Text>
          </Row>
        </View>

        {/* Active goal */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active goal</Text>
          {goal ? (
            <>
              <Row label="Type">
                <Text style={styles.rowValue}>{GOAL_LABELS[goal.type] ?? goal.type}</Text>
              </Row>
              <Row label="Calorie target">
                <Text style={styles.rowValue}>{goal.calorie_target ?? '—'} kcal</Text>
              </Row>
              <Row label="Protein target">
                <Text style={styles.rowValue}>{goal.protein_g ?? '—'} g</Text>
              </Row>
              <Row label="Weekly rate">
                <Text style={styles.rowValue}>
                  {goal.weekly_target_rate
                    ? `${goal.weekly_target_rate > 0 ? '+' : ''}${goal.weekly_target_rate} kg/week`
                    : '—'}
                </Text>
              </Row>
              <Row label="Difficulty">
                <Text style={styles.rowValue}>{goal.difficulty ?? '—'}</Text>
              </Row>
              <Row label="Started">
                <Text style={styles.rowValue}>{goal.start_date}</Text>
              </Row>
              <TouchableOpacity style={styles.completeGoalBtn} onPress={handleCompleteGoal}>
                <Text style={styles.completeGoalText}>✅ Mark goal as complete</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.noGoal}>No active goal. Complete onboarding to set one.</Text>
          )}
        </View>

        {/* Account */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>

          <TouchableOpacity
            style={[styles.actionRow, signingOut && styles.disabled]}
            onPress={handleSignOut}
            disabled={signingOut}
          >
            <Ionicons name="log-out-outline" size={20} color={colors.text} />
            <Text style={styles.actionText}>Sign out</Text>
            {signingOut && <ActivityIndicator size="small" color={colors.textMuted} />}
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionRow} onPress={handleDeleteAccount}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
            <Text style={[styles.actionText, { color: colors.danger }]}>Delete account</Text>
          </TouchableOpacity>
        </View>

        {/* App info */}
        <View style={styles.appInfo}>
          <Text style={styles.appInfoText}>CalorieApp · MVP v1.0</Text>
          <Text style={styles.appInfoText}>Adaptive nutrition tracking</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Helper row component
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={rowStyles.row}>
      <Text style={rowStyles.label}>{label}</Text>
      {children}
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  label: { color: colors.textMuted, fontSize: 14 },
});

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  loadingCenter:    { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container:        { padding: spacing.lg, gap: spacing.lg, paddingBottom: 80 },
  header:           { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar:           { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText:       { color: '#fff', fontSize: 24, fontWeight: '700' },
  headerInfo:       { flex: 1 },
  profileName:      { color: colors.text, fontSize: 18, fontWeight: '700' },
  profileEmail:     { color: colors.textMuted, fontSize: 13 },
  editBtn:          { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  editBtnText:      { color: colors.primary, fontSize: 14, fontWeight: '600' },
  section:          { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.xs },
  sectionTitle:     { color: colors.textMuted, fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: spacing.xs },
  rowValue:         { color: colors.text, fontSize: 14, fontWeight: '500' },
  inlineInput:      { color: colors.text, fontSize: 14, fontWeight: '500', borderBottomWidth: 1, borderBottomColor: colors.primary, minWidth: 80, textAlign: 'right', paddingVertical: 2 },
  noGoal:           { color: colors.textMuted, fontSize: 13 },
  completeGoalBtn:  { marginTop: spacing.sm, padding: spacing.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  completeGoalText: { color: colors.textMuted, fontSize: 13 },
  actionRow:        { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  actionText:       { color: colors.text, fontSize: 15, flex: 1 },
  disabled:         { opacity: 0.5 },
  appInfo:          { alignItems: 'center', paddingVertical: spacing.md, gap: 4 },
  appInfoText:      { color: colors.textDim, fontSize: 12 },
});
import React, { useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  RefreshControl, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDashboard } from '../../hooks/useDahsboards';
import CalorieRing    from '../../dashboard/CalorieRing';
import MacroBar       from '../../dashboard/MacroBar';
import WeightChart    from '../../dashboard/WeightChart';
import GoalCard       from '../../dashboard/GoalCard';
import AdaptationCard from '../../dashboard/AdaptationCard';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { profile, goal, todayTotals, weightHistory, adjustments, loading, refresh } = useDashboard();
  const styles = makeStyles(colors)

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  const calorieTarget = goal?.calorie_target ?? 2000;
  const proteinTarget = goal?.protein_g      ?? 150;
  const carbsTarget   = goal?.carbs_g        ?? 200;
  const fatTarget     = goal?.fat_g          ?? 65;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hey {profile?.name?.split(' ')[0] ?? 'there'} 👋</Text>
            <Text style={styles.date}>{today}</Text>
          </View>
        </View>

        {/* Calorie ring */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Calories today</Text>
          <View style={styles.ringWrapper}>
            <CalorieRing consumed={Math.round(todayTotals.calories)} target={calorieTarget} />
          </View>
        </View>

        {/* Macros */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Macros</Text>
          <View style={styles.macros}>
            <MacroBar label="Protein" consumed={todayTotals.protein_g} target={proteinTarget} color="#6C63FF" />
            <MacroBar label="Carbs"   consumed={todayTotals.carbs_g}   target={carbsTarget}   color="#FF6B6B" />
            <MacroBar label="Fat"     consumed={todayTotals.fat_g}     target={fatTarget}     color="#FFD93D" />
          </View>
        </View>

        {/* Weight trend */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weight trend — 7 days</Text>
          <WeightChart data={weightHistory} />
        </View>

        {/* Goal */}
        {goal && <GoalCard goal={goal} />}

        {/* Adaptive engine */}
        <AdaptationCard adjustments={adjustments} />

        {/* Quick log hint */}
        <View style={styles.hint}>
          <Text style={styles.hintText}>
            💡 Tap <Text style={{ color: colors.primary }}>Food</Text> to log your meals
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


function makeStyles(colors: any) {
  return StyleSheet.create({
    safe:        { flex: 1, backgroundColor: colors.bg },
    container:   { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
    header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    greeting:    { color: colors.text, fontSize: 22, fontWeight: '700' },
    date:        { color: colors.textMuted, fontSize: 13, marginTop: 2 },
    card:        { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    cardTitle:   { color: colors.textMuted, fontSize: 13, fontWeight: '500', marginBottom: spacing.md },
    ringWrapper: { alignItems: 'center', paddingVertical: spacing.sm },
    macros:      { gap: spacing.md },
    hint:        { alignItems: 'center', paddingVertical: spacing.md },
    hintText:    { color: colors.textMuted, fontSize: 13 },
  });
}
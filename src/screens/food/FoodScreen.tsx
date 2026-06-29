import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  RefreshControl, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { foodService } from '../../services/food';
import { dashboardService } from '../../services/dashboard';
import { FoodLog, MealType, Goal } from '../../types';
import MealSection  from '../../components/food/MealSelection';
import AddFoodModal from '../../components/food/AddFoodModal';
import { supabase } from '../../services/supabase';

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function FoodScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [logs,        setLogs]        = useState<FoodLog[]>([]);
  const [goal,        setGoal]        = useState<Goal | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [modalMeal,   setModalMeal]   = useState<MealType | null>(null);
  const [userId,      setUserId]      = useState('');

  const today = new Date().toISOString().split('T')[0];

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const [l, g] = await Promise.all([
        foodService.getTodayLogs(user.id, today),
        dashboardService.getActiveGoal(user.id),
      ]);
      setLogs(l);
      setGoal(g);
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    try {
      await foodService.deleteLog(id);
      setLogs(prev => prev.filter(l => l.id !== id));
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const totals = logs.reduce(
    (acc, l) => ({
      cal: acc.cal + l.calories,
      pro: acc.pro + l.protein_g,
      carb: acc.carb + l.carbs_g,
      fat: acc.fat + l.fat_g,
    }),
    { cal: 0, pro: 0, carb: 0, fat: 0 }
  );

  const target = goal?.calorie_target ?? 2000;
  const remaining = target - Math.round(totals.cal);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Food diary</Text>
          <Text style={styles.date}>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
        </View>

        <View style={styles.quickLinks}>
          <TouchableOpacity style={styles.quickLink} onPress={() => navigation.navigate('Recipes')}>
            <Ionicons name="restaurant-outline" size={16} color={colors.primary} />
            <Text style={styles.quickLinkText}>Recipes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickLink} onPress={() => navigation.navigate('MyFoods')}>
            <Ionicons name="bookmark-outline" size={16} color={colors.primary} />
            <Text style={styles.quickLinkText}>My foods</Text>
          </TouchableOpacity>
        </View>
        {/* Daily summary bar */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryMain}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>{Math.round(totals.cal)}</Text>
              <Text style={styles.summaryLabel}>eaten</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>{target}</Text>
              <Text style={styles.summaryLabel}>target</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: remaining < 0 ? colors.danger : colors.success }]}>
                {remaining < 0 ? '+' + Math.abs(remaining) : remaining}
              </Text>
              <Text style={styles.summaryLabel}>{remaining < 0 ? 'over' : 'left'}</Text>
            </View>
          </View>

          {/* Macro summary */}
          <View style={styles.macroSummary}>
            <Text style={styles.macroItem}>P <Text style={styles.macroVal}>{Math.round(totals.pro)}g</Text></Text>
            <Text style={styles.macroItem}>C <Text style={styles.macroVal}>{Math.round(totals.carb)}g</Text></Text>
            <Text style={styles.macroItem}>F <Text style={styles.macroVal}>{Math.round(totals.fat)}g</Text></Text>
          </View>
        </View>

        {/* Meal sections */}
        {MEALS.map(meal => (
          <MealSection
            key={meal}
            meal={meal}
            logs={logs.filter(l => l.meal_type === meal)}
            onAdd={setModalMeal}
            onDelete={handleDelete}
          />
        ))}
      </ScrollView>

      {/* Add food modal */}
      {modalMeal && (
        <AddFoodModal
          visible={!!modalMeal}
          meal={modalMeal}
          date={today}
          onClose={() => setModalMeal(null)}
          onLogged={() => { setModalMeal(null); load(); }}
        />
      )}
    </SafeAreaView>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    safe:          { flex: 1, backgroundColor: colors.bg },
    container:     { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
    header:        { gap: 2 },
    title:         { color: colors.text, fontSize: 24, fontWeight: '700' },
    date:          { color: colors.textMuted, fontSize: 13, marginTop: 2 },
    quickLinks:    { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.xs },
    quickLink:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
    quickLinkText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
    summaryCard:   { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
    summaryMain:   { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
    summaryItem:   { alignItems: 'center' },
    summaryVal:    { color: colors.text, fontSize: 22, fontWeight: '700' },
    summaryLabel:  { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    summaryDivider:{ width: 1, height: 36, backgroundColor: colors.border },
    macroSummary:  { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
    macroItem:     { color: colors.textMuted, fontSize: 13 },
    macroVal:      { color: colors.text, fontWeight: '600' },
  });
}
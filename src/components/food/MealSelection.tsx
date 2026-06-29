import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { FoodLog, MealType } from '../../types';
import { useTheme } from '../../hooks/useTheme';

interface Props {
  meal:     MealType;
  logs:     FoodLog[];
  onAdd:    (meal: MealType) => void;
  onDelete: (id: string) => void;
}

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: '🌅 Breakfast', lunch: '☀️ Lunch', dinner: '🌙 Dinner', snack: '🍎 Snack',
};

export default function MealSection({ meal, logs, onAdd, onDelete }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const total = logs.reduce((sum, l) => sum + l.calories, 0);

  const confirmDelete = (id: string, name: string) => {
    Alert.alert('Remove item', `Remove "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => onDelete(id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{MEAL_LABELS[meal]}</Text>
        <View style={styles.headerRight}>
          {logs.length > 0 && <Text style={styles.total}>{Math.round(total)} kcal</Text>}
          <TouchableOpacity style={styles.addBtn} onPress={() => onAdd(meal)}>
            <Ionicons name="add" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {logs.length === 0 ? (
        <TouchableOpacity style={styles.emptyRow} onPress={() => onAdd(meal)}>
          <Text style={styles.emptyText}>Tap + to add food</Text>
        </TouchableOpacity>
      ) : (
        logs.map(log => (
          <View key={log.id} style={styles.logRow}>
            <View style={styles.logInfo}>
              <Text style={styles.logName} numberOfLines={1}>{log.food_name}</Text>
              <Text style={styles.logMeta}>
                {log.weight_g ? `${log.weight_g}g · ` : ''}
                P:{Math.round(log.protein_g)}g  C:{Math.round(log.carbs_g)}g  F:{Math.round(log.fat_g)}g
              </Text>
            </View>
            <View style={styles.logRight}>
              <Text style={styles.logCal}>{Math.round(log.calories)}</Text>
              <Text style={styles.logCalLabel}>kcal</Text>
            </View>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => confirmDelete(log.id, log.food_name)}>
              <Ionicons name="trash-outline" size={16} color={colors.textDim} />
            </TouchableOpacity>
          </View>
        ))
      )}
    </View>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    container:    { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
    header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
    title:        { color: colors.text, fontSize: 15, fontWeight: '600' },
    headerRight:  { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    total:        { color: colors.textMuted, fontSize: 13 },
    addBtn:       { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary + '22', alignItems: 'center', justifyContent: 'center' },
    emptyRow:     { padding: spacing.md },
    emptyText:    { color: colors.textDim, fontSize: 13 },
    logRow:       { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
    logInfo:      { flex: 1 },
    logName:      { color: colors.text, fontSize: 14, fontWeight: '500' },
    logMeta:      { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    logRight:     { alignItems: 'flex-end', marginRight: spacing.sm },
    logCal:       { color: colors.text, fontSize: 15, fontWeight: '600' },
    logCalLabel:  { color: colors.textMuted, fontSize: 10 },
    deleteBtn:    { padding: spacing.xs },
  });
}
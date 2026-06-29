import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { foodService, FoodSearchResult } from '../../services/food';
import { supabase } from '../../services/supabase';
import { useTheme } from '../../hooks/useTheme';

interface Props { navigation: any; }

export default function MyFoodsScreen({ navigation }: Props) {
    const { colors } = useTheme();
    const styles = makeStyles(colors);
  const [foods,   setFoods]   = useState<FoodSearchResult[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const f = await foodService.getCustomFoods(user.id);
      setFoods(f);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation, load]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>My foods</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('CustomFood', {})}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : (
        <FlatList
          data={foods}
          keyExtractor={f => f.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🍳</Text>
              <Text style={styles.emptyTitle}>No custom foods yet</Text>
              <Text style={styles.emptyText}>
                Add homemade meals or foods missing from the database. They'll appear first in search.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => navigation.navigate('CustomFood', {})}
              >
                <Text style={styles.emptyBtnText}>+ Add your first food</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.foodRow}
              onPress={() => navigation.navigate('CustomFood', { editFood: item })}
            >
              <View style={styles.foodInfo}>
                <Text style={styles.foodName}>{item.name}</Text>
                <Text style={styles.foodMeta}>
                  {item.calories_per_100g} kcal · P:{item.protein_per_100g}g  C:{item.carbs_per_100g}g  F:{item.fat_per_100g}g per 100g
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textDim} />
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    safe:        { flex: 1, backgroundColor: colors.bg },
    header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg },
    title:       { color: colors.text, fontSize: 24, fontWeight: '700' },
    addBtn:      { backgroundColor: colors.primary, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list:        { padding: spacing.lg, paddingTop: 0, gap: spacing.sm, flexGrow: 1 },
    foodRow:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    foodInfo:    { flex: 1 },
    foodName:    { color: colors.text, fontSize: 15, fontWeight: '500' },
    foodMeta:    { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    empty:       { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingHorizontal: spacing.xl, gap: spacing.sm },
    emptyEmoji:  { fontSize: 40 },
    emptyTitle:  { color: colors.text, fontSize: 17, fontWeight: '600' },
    emptyText:   { color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
    emptyBtn:    { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, marginTop: spacing.sm },
    emptyBtnText:{ color: '#fff', fontWeight: '600', fontSize: 14 },
})
};
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { recipeService } from '../../services/recipes';
import { Recipe } from '../../types';
import { supabase } from '../../services/supabase';
import { useTheme } from '../../hooks/useTheme';

interface Props { navigation: any; }

export default function RecipesScreen({ navigation }: Props) {
    const { colors } = useTheme();
    const styles = makeStyles(colors);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading,  setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const r = await recipeService.getRecipes(user.id);
      setRecipes(r);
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
        <Text style={styles.title}>Recipes</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('RecipeBuilder', {})}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={r => r.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🍲</Text>
              <Text style={styles.emptyTitle}>No recipes yet</Text>
              <Text style={styles.emptyText}>
                Build a recipe from raw ingredients and the app calculates accurate macros per 100g for any portion.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => navigation.navigate('RecipeBuilder', {})}
              >
                <Text style={styles.emptyBtnText}>+ Create your first recipe</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.recipeRow}
              onPress={() => navigation.navigate('RecipeBuilder', { editRecipeId: item.id })}
            >
              <View style={styles.recipeInfo}>
                <Text style={styles.recipeName}>{item.name}</Text>
                <Text style={styles.recipeMeta}>
                  {item.cooked_weight_g}g total · {item.calories_per_100g} kcal/100g
                </Text>
                <Text style={styles.recipeMacros}>
                  P:{item.protein_per_100g}g  C:{item.carbs_per_100g}g  F:{item.fat_per_100g}g per 100g
                </Text>
              </View>
              {item.is_shared && (
                <View style={styles.sharedBadge}>
                  <Ionicons name="people" size={12} color={colors.primary} />
                </View>
              )}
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
      recipeRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
      recipeInfo:  { flex: 1 },
      recipeName:  { color: colors.text, fontSize: 15, fontWeight: '500' },
      recipeMeta:  { color: colors.textMuted, fontSize: 12, marginTop: 2 },
      recipeMacros:{ color: colors.textDim, fontSize: 11, marginTop: 2 },
      sharedBadge: { backgroundColor: '#6C63FF22', borderRadius: radius.sm, padding: 4 },
      empty:       { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingHorizontal: spacing.xl, gap: spacing.sm },
      emptyEmoji:  { fontSize: 40 },
      emptyTitle:  { color: colors.text, fontSize: 17, fontWeight: '600' },
      emptyText:   { color: colors.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
      emptyBtn:    { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, marginTop: spacing.sm },
      emptyBtnText:{ color: '#fff', fontWeight: '600', fontSize: 14 },
  })
}

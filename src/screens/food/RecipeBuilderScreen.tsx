import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, Modal, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { foodService, FoodSearchResult } from '../../services/food';
import { recipeService, RecipeIngredientInput, calculateRecipeTotals, calculatePer100g } from '../../services/recipes';
import { supabase } from '../../services/supabase';
import { useTheme } from '../../hooks/useTheme';

interface Props { navigation: any; route?: { params?: { editRecipeId?: string } }; }

export default function RecipeBuilderScreen({ navigation, route }: Props) {
    const { colors } = useTheme();
    const styles = makeStyles(colors);
  const editRecipeId = route?.params?.editRecipeId;
  const isEditing     = !!editRecipeId;

  const [loading,      setLoading]      = useState(isEditing);
  const [name,         setName]         = useState('');
  const [cookedWeight, setCookedWeight] = useState('');
  const [ingredients,  setIngredients]  = useState<RecipeIngredientInput[]>([]);
  const [isShared,     setIsShared]     = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [userId,       setUserId]       = useState('');

  // Add-ingredient modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [query,        setQuery]        = useState('');
  const [results,      setResults]      = useState<FoodSearchResult[]>([]);
  const [searching,    setSearching]    = useState(false);
  const [pickedFood,   setPickedFood]   = useState<FoodSearchResult | null>(null);
  const [ingredientWeight, setIngredientWeight] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

  useEffect(() => {
    if (isEditing) {
      recipeService.getRecipeWithIngredients(editRecipeId!).then(r => {
        setName(r.name);
        setCookedWeight(String(r.cooked_weight_g));
        setIsShared(r.is_shared);
        setIngredients(r.ingredients.map(i => ({
          food_name: i.food_name,
          weight_g:  i.weight_g,
          calories:  i.calories,
          protein_g: i.protein_g,
          carbs_g:   i.carbs_g,
          fat_g:     i.fat_g,
        })));
        setLoading(false);
      }).catch(err => {
        Alert.alert('Error', err.message);
        setLoading(false);
      });
    }
  }, [editRecipeId]);

  // Search debounce inside the add-ingredient modal
  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await foodService.searchFoods(query, userId);
        setResults(res);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, userId]);

  const totals  = calculateRecipeTotals(ingredients);
  const per100g = cookedWeight && Number(cookedWeight) > 0
    ? calculatePer100g(totals, Number(cookedWeight))
    : null;

  const openAddIngredient = () => {
    setQuery(''); setResults([]); setPickedFood(null); setIngredientWeight('');
    setShowAddModal(true);
  };

  const pickFood = (food: FoodSearchResult) => {
    setPickedFood(food);
    setIngredientWeight(food.serving_size_g ? String(food.serving_size_g) : '100');
  };

  const confirmAddIngredient = () => {
    if (!pickedFood) return;
    const w = parseFloat(ingredientWeight);
    if (!w || w <= 0) return Alert.alert('Error', 'Enter a valid weight');

    const factor = w / 100;
    const newIngredient: RecipeIngredientInput = {
      food_name: pickedFood.name,
      weight_g:  w,
      calories:  Math.round(pickedFood.calories_per_100g * factor),
      protein_g: Math.round(pickedFood.protein_per_100g  * factor * 10) / 10,
      carbs_g:   Math.round(pickedFood.carbs_per_100g    * factor * 10) / 10,
      fat_g:     Math.round(pickedFood.fat_per_100g      * factor * 10) / 10,
    };
    setIngredients(prev => [...prev, newIngredient]);
    setShowAddModal(false);
  };

  const removeIngredient = (index: number) => {
    setIngredients(prev => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    if (!name.trim())                           { Alert.alert('Required', 'Enter a recipe name'); return false; }
    if (ingredients.length === 0)                { Alert.alert('Required', 'Add at least one ingredient'); return false; }
    if (!cookedWeight || Number(cookedWeight) <= 0) { Alert.alert('Required', 'Enter the final cooked weight'); return false; }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      if (isEditing) {
        await recipeService.updateRecipe(editRecipeId!, {
          name: name.trim(),
          cooked_weight_g: Number(cookedWeight),
          ingredients,
          is_shared: isShared,
        });
      } else {
        await recipeService.createRecipe(userId, {
          name: name.trim(),
          cooked_weight_g: Number(cookedWeight),
          ingredients,
          is_shared: isShared,
        });
      }
      Alert.alert(
        isEditing ? 'Recipe updated!' : 'Recipe saved!',
        per100g ? `${per100g.calories_per_100g} kcal per 100g` : undefined,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEditing ? 'Edit recipe' : 'New recipe'}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Recipe name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Chicken biryani"
            placeholderTextColor={colors.textDim}
          />

          {/* Ingredients */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Ingredients (raw)</Text>
            <TouchableOpacity style={styles.addIngBtn} onPress={openAddIngredient}>
              <Ionicons name="add" size={18} color={colors.primary} />
              <Text style={styles.addIngText}>Add</Text>
            </TouchableOpacity>
          </View>

          {ingredients.length === 0 ? (
            <Text style={styles.emptyIngredients}>No ingredients yet — tap Add to start building your recipe.</Text>
          ) : (
            ingredients.map((ing, i) => (
              <View key={i} style={styles.ingredientRow}>
                <View style={styles.ingredientInfo}>
                  <Text style={styles.ingredientName}>{ing.food_name}</Text>
                  <Text style={styles.ingredientMeta}>
                    {ing.weight_g}g · {ing.calories} kcal · P:{ing.protein_g}g C:{ing.carbs_g}g F:{ing.fat_g}g
                  </Text>
                </View>
                <TouchableOpacity onPress={() => removeIngredient(i)}>
                  <Ionicons name="trash-outline" size={18} color={colors.textDim} />
                </TouchableOpacity>
              </View>
            ))
          )}

          {ingredients.length > 0 && (
            <View style={styles.rawTotals}>
              <Text style={styles.rawTotalsText}>
                Raw total: {totals.totalRawWeight}g · {Math.round(totals.totalCalories)} kcal
              </Text>
            </View>
          )}

          {/* Cooked weight */}
          <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Final cooked weight</Text>
          <Text style={styles.subHint}>
            Weigh the finished dish after cooking (water loss/gain changes the total weight, which is why this matters).
          </Text>
          <TextInput
            style={styles.input}
            value={cookedWeight}
            onChangeText={setCookedWeight}
            placeholder="e.g. 850"
            placeholderTextColor={colors.textDim}
            keyboardType="numeric"
          />

          {/* Per 100g preview */}
          {per100g && (
            <View style={styles.preview}>
              <Text style={styles.previewTitle}>Per 100g (calculated)</Text>
              <View style={styles.previewRow}>
                <PreviewStat label="kcal"    value={per100g.calories_per_100g} />
                <PreviewStat label="protein" value={`${per100g.protein_per_100g}g`} />
                <PreviewStat label="carbs"   value={`${per100g.carbs_per_100g}g`} />
                <PreviewStat label="fat"     value={`${per100g.fat_per_100g}g`} />
              </View>
            </View>
          )}

          {/* Share toggle */}
          <TouchableOpacity style={styles.shareRow} onPress={() => setIsShared(!isShared)}>
            <View style={styles.shareInfo}>
              <Text style={styles.shareTitle}>Share this recipe</Text>
              <Text style={styles.shareDesc}>Other users will be able to see and use it</Text>
            </View>
            <View style={[styles.toggle, isShared && styles.toggleActive]}>
              <View style={[styles.toggleDot, isShared && styles.toggleDotActive]} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.disabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.saveBtnText}>{isEditing ? 'Save changes' : 'Save recipe'}</Text>
            }
          </TouchableOpacity>
        </ScrollView>

        {/* Add ingredient modal */}
        <Modal visible={showAddModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAddModal(false)}>
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add ingredient</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {!pickedFood ? (
              <>
                <View style={styles.searchRow}>
                  <Ionicons name="search" size={18} color={colors.textDim} style={{ marginRight: spacing.sm }} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search ingredient..."
                    placeholderTextColor={colors.textDim}
                    value={query}
                    onChangeText={setQuery}
                    autoFocus
                  />
                  {searching && <ActivityIndicator size="small" color={colors.primary} />}
                </View>
                <FlatList
                  data={results}
                  keyExtractor={i => i.id}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.resultRow} onPress={() => pickFood(item)}>
                      <Text style={styles.resultName}>{item.name}</Text>
                      <Text style={styles.resultMeta}>{item.calories_per_100g} kcal per 100g</Text>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    query.length > 1 && !searching
                      ? <Text style={styles.noResults}>No results for "{query}"</Text>
                      : null
                  }
                />
              </>
            ) : (
              <View style={styles.ingForm}>
                <Text style={styles.selectedName}>{pickedFood.name}</Text>
                <Text style={styles.label}>Weight used (grams)</Text>
                <TextInput
                  style={styles.input}
                  value={ingredientWeight}
                  onChangeText={setIngredientWeight}
                  keyboardType="numeric"
                  autoFocus
                />
                <TouchableOpacity style={styles.saveBtn} onPress={confirmAddIngredient}>
                  <Text style={styles.saveBtnText}>Add to recipe</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setPickedFood(null)} style={{ alignItems: 'center', padding: spacing.sm }}>
                  <Text style={{ color: colors.textMuted }}>Choose different ingredient</Text>
                </TouchableOpacity>
              </View>
            )}
          </SafeAreaView>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PreviewStat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '700' }}>{value}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 11 }}>{label}</Text>
    </View>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
  safe:              { flex: 1, backgroundColor: colors.bg },
  center:            { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header:            { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle:       { color: colors.text, fontSize: 17, fontWeight: '700' },
  container:         { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  label:             { color: colors.textMuted, fontSize: 13, marginTop: spacing.sm },
  input:             { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 15 },
  sectionHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg },
  sectionTitle:      { color: colors.text, fontSize: 15, fontWeight: '600' },
  addIngBtn:         { flexDirection: 'row', alignItems: 'center', gap: 2 },
  addIngText:        { color: colors.primary, fontSize: 14, fontWeight: '600' },
  emptyIngredients:  { color: colors.textDim, fontSize: 13, paddingVertical: spacing.md },
  ingredientRow:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginTop: spacing.xs },
  ingredientInfo:    { flex: 1 },
  ingredientName:    { color: colors.text, fontSize: 14, fontWeight: '500' },
  ingredientMeta:    { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  rawTotals:         { paddingTop: spacing.sm },
  rawTotalsText:     { color: colors.textDim, fontSize: 12 },
  subHint:           { color: colors.textDim, fontSize: 12, lineHeight: 18 },
  preview:           { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.primary + '44', marginTop: spacing.sm },
  previewTitle:      { color: colors.textMuted, fontSize: 12, marginBottom: spacing.sm },
  previewRow:        { flexDirection: 'row' },
  shareRow:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginTop: spacing.lg },
  shareInfo:         { flex: 1 },
  shareTitle:        { color: colors.text, fontSize: 14, fontWeight: '500' },
  shareDesc:         { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  toggle:            { width: 44, height: 26, borderRadius: 13, backgroundColor: colors.border, padding: 2 },
  toggleActive:      { backgroundColor: colors.primary },
  toggleDot:         { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
  toggleDotActive:   { transform: [{ translateX: 18 }] },
  saveBtn:           { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.xl },
  saveBtnText:       { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled:          { opacity: 0.6 },
  modal:             { flex: 1, backgroundColor: colors.bg },
  modalHeader:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle:        { color: colors.text, fontSize: 18, fontWeight: '700' },
  searchRow:         { flexDirection: 'row', alignItems: 'center', margin: spacing.lg, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  searchInput:       { flex: 1, color: colors.text, fontSize: 15, paddingVertical: spacing.md },
  resultRow:         { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  resultName:        { color: colors.text, fontSize: 14, fontWeight: '500' },
  resultMeta:        { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  noResults:         { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl },
  ingForm:           { padding: spacing.lg, gap: spacing.sm },
  selectedName:      { color: colors.text, fontSize: 16, fontWeight: '600' },
})
};
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { foodService } from '../../services/food';
import { supabase } from '../../services/supabase';
import { useTheme } from '../../hooks/useTheme';

interface Props {
  navigation: any;
  route?: { params?: { editFood?: any } };
}

export default function CustomFoodScreen({ navigation, route }: Props) {
  const editFood = route?.params?.editFood;
  const isEditing = !!editFood;
    const { colors } = useTheme();
    const styles = makeStyles(colors);
  const [name,        setName]        = useState(editFood?.name ?? '');
  const [calories,    setCalories]    = useState(editFood?.calories_per_100g ? String(editFood.calories_per_100g) : '');
  const [protein,     setProtein]     = useState(editFood?.protein_per_100g  ? String(editFood.protein_per_100g)  : '');
  const [carbs,       setCarbs]       = useState(editFood?.carbs_per_100g    ? String(editFood.carbs_per_100g)    : '');
  const [fat,         setFat]         = useState(editFood?.fat_per_100g     ? String(editFood.fat_per_100g)      : '');
  const [servingSize, setServingSize] = useState(editFood?.serving_size_g   ? String(editFood.serving_size_g)    : '100');
  const [saving,      setSaving]      = useState(false);
  const [userId,      setUserId]      = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

  // Calculated calories from macros (sanity check)
  const calculatedCalories = (Number(protein) || 0) * 4 + (Number(carbs) || 0) * 4 + (Number(fat) || 0) * 9;
  const enteredCalories    = Number(calories) || 0;
  const calorieMismatch    = calories && Math.abs(calculatedCalories - enteredCalories) > 30;

  const validate = (): boolean => {
    if (!name.trim())                          { Alert.alert('Required', 'Enter a food name'); return false; }
    if (!calories || Number(calories) <= 0)    { Alert.alert('Required', 'Enter calories per 100g'); return false; }
    if (protein  && Number(protein)  < 0)      { Alert.alert('Invalid', 'Protein cannot be negative'); return false; }
    if (carbs    && Number(carbs)    < 0)      { Alert.alert('Invalid', 'Carbs cannot be negative'); return false; }
    if (fat      && Number(fat)      < 0)      { Alert.alert('Invalid', 'Fat cannot be negative'); return false; }
    if (!servingSize || Number(servingSize) <= 0) { Alert.alert('Required', 'Enter a serving size'); return false; }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      const payload = {
        name:              name.trim(),
        calories_per_100g: Number(calories),
        protein_per_100g:  Number(protein) || 0,
        carbs_per_100g:    Number(carbs)   || 0,
        fat_per_100g:      Number(fat)     || 0,
        serving_size_g:    Number(servingSize),
      };

      if (isEditing) {
        await foodService.updateCustomFood(editFood.id, payload);
      } else {
        await foodService.createCustomFood(userId, payload);
      }

      Alert.alert(
        isEditing ? 'Updated!' : 'Saved!',
        `"${name}" ${isEditing ? 'updated' : 'added to your custom foods'}.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete food', `Remove "${editFood.name}" from your custom foods?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await foodService.deleteCustomFood(editFood.id);
            navigation.goBack();
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEditing ? 'Edit food' : 'New custom food'}</Text>
          {isEditing
            ? <TouchableOpacity onPress={handleDelete}>
                <Ionicons name="trash-outline" size={22} color={colors.danger} />
              </TouchableOpacity>
            : <View style={{ width: 22 }} />
          }
        </View>

        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.hint}>
            Enter nutrition values per 100g — this lets the app calculate any portion accurately when you log it.
          </Text>

          <Text style={styles.label}>Food name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Mum's chicken curry"
            placeholderTextColor={colors.textDim}
          />

          <Text style={styles.sectionTitle}>Per 100g</Text>

          <Text style={styles.label}>Calories (kcal)</Text>
          <TextInput
            style={styles.input}
            value={calories}
            onChangeText={setCalories}
            placeholder="e.g. 250"
            placeholderTextColor={colors.textDim}
            keyboardType="numeric"
          />

          <View style={styles.macroRow}>
            <View style={styles.macroField}>
              <Text style={styles.label}>Protein (g)</Text>
              <TextInput
                style={styles.input}
                value={protein}
                onChangeText={setProtein}
                placeholder="0"
                placeholderTextColor={colors.textDim}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.macroField}>
              <Text style={styles.label}>Carbs (g)</Text>
              <TextInput
                style={styles.input}
                value={carbs}
                onChangeText={setCarbs}
                placeholder="0"
                placeholderTextColor={colors.textDim}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.macroField}>
              <Text style={styles.label}>Fat (g)</Text>
              <TextInput
                style={styles.input}
                value={fat}
                onChangeText={setFat}
                placeholder="0"
                placeholderTextColor={colors.textDim}
                keyboardType="numeric"
              />
            </View>
          </View>

          {calorieMismatch && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                ⚠️ Your macros add up to ~{Math.round(calculatedCalories)} kcal, but you entered {enteredCalories} kcal. Double check your numbers.
              </Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Default serving</Text>
          <Text style={styles.label}>Typical serving size (g)</Text>
          <TextInput
            style={styles.input}
            value={servingSize}
            onChangeText={setServingSize}
            placeholder="e.g. 150"
            placeholderTextColor={colors.textDim}
            keyboardType="numeric"
          />
          <Text style={styles.subHint}>This pre-fills the amount when you log this food — you can always change it.</Text>

          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.disabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.saveBtnText}>{isEditing ? 'Save changes' : 'Add custom food'}</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


function makeStyles(colors: any) {
  return StyleSheet.create({
      safe:          { flex: 1, backgroundColor: colors.bg },
      header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
      headerTitle:   { color: colors.text, fontSize: 17, fontWeight: '700' },
      container:     { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
      hint:          { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginBottom: spacing.sm },
      label:         { color: colors.textMuted, fontSize: 13, marginTop: spacing.sm },
      input:         { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 15 },
      sectionTitle:  { color: colors.text, fontSize: 15, fontWeight: '600', marginTop: spacing.lg },
      macroRow:      { flexDirection: 'row', gap: spacing.sm },
      macroField:    { flex: 1 },
      warningBox:    { backgroundColor: '#3a2a1a', borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: colors.warning + '44' },
      warningText:   { color: colors.warning, fontSize: 12, lineHeight: 18 },
      subHint:       { color: colors.textDim, fontSize: 12 },
      saveBtn:       { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.xl },
      saveBtnText:   { color: '#fff', fontWeight: '700', fontSize: 16 },
      disabled:      { opacity: 0.6 },
  })
}

const styles = StyleSheet.create({
});
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Modal, FlatList, ActivityIndicator, KeyboardAvoidingView,
  Platform, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MealType } from '../../types';
import { supabase } from '../../services/supabase';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { foodService, FoodSearchResult, sourceBadge } from '../../services/food';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

interface Props {
  visible:   boolean;
  meal:      MealType;
  date:      string;
  onClose:   () => void;
  onLogged:  () => void;
}

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack',
};

export default function AddFoodModal({ visible, meal, date, onClose, onLogged }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const insets = useSafeAreaInsets();
  const [query,      setQuery]      = useState('');
  const [results,    setResults]    = useState<FoodSearchResult[]>([]);
  const [searching,  setSearching]  = useState(false);
  const [selected,   setSelected]   = useState<FoodSearchResult | null>(null);
  const [weight,     setWeight]     = useState('');
  const [confidence, setConfidence] = useState<'high' | 'medium' | 'low'>('high');
  const [logging,    setLogging]    = useState(false);
  const [userId,     setUserId]     = useState<string>('');
  const [scanning,    setScanning]    = useState(false);
  const [permission,  requestPermission] = useCameraPermissions();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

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

  const reset = () => {
    setQuery(''); setResults([]); setSelected(null);
    setWeight(''); setConfidence('high');
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSelect = (food: FoodSearchResult) => {
    setSelected(food);
    setWeight(food.serving_size_g ? String(food.serving_size_g) : '100');
  };

  const handleLog = async () => {
    if (!selected) return;
    const w = parseFloat(weight);
    if (!w || w <= 0) return Alert.alert('Error', 'Enter a valid weight');
    try {
      setLogging(true);
      await foodService.logFood({
        userId, date, food: selected,
        weight_g: w, meal_type: meal, confidence,
      });
      reset();
      onLogged();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLogging(false);
    }
  };
  const handleBarcode = async ({ data }: { data: string }) => {
    if (!scanning) return; // prevent multiple scans
    setScanning(false);
    setSearching(true);
    try {
      const result = await foodService.lookupBarcode(data);
      if (result) {
        handleSelect(result);
      } else {
        Alert.alert('Not found', 'No nutrition data found for this barcode. Try searching by name.');
      }
    } finally {
      setSearching(false);
    }
  };
  const openScanner = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission needed', 'Camera access is required for barcode scanning.');
        return;
      }
    }
    setScanning(true);
  };

  const previewMacros = selected && weight ? (() => {
    const f = parseFloat(weight) / 100;
    return {
      cal:  Math.round(selected.calories_per_100g * f),
      pro:  Math.round(selected.protein_per_100g  * f * 10) / 10,
      carb: Math.round(selected.carbs_per_100g    * f * 10) / 10,
      fat:  Math.round(selected.fat_per_100g      * f * 10) / 10,
    };
  })() : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        style={{ flex: 1, backgroundColor: colors.bg }}
        edges={['top', 'left', 'right']}
      >
        <KeyboardAvoidingView
          style={styles.modal}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >

        {/* Header */}
        <View
            style={[
              styles.modalHeader,
              {
                paddingTop: insets.top + 8,
              },
            ]}
          >
          <Text style={styles.modalTitle}>Add to {MEAL_LABELS[meal]}</Text>
          <TouchableOpacity onPress={handleClose}>
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {!selected ? (
          <>
            {/* Search */}
            <View style={styles.searchRow}>
              <Ionicons name="search" size={18} color={colors.textDim} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search foods..."
                placeholderTextColor={colors.textDim}
                value={query}
                onChangeText={setQuery}
                autoFocus
              />
              {searching && <ActivityIndicator size="small" color={colors.primary} />}
              <TouchableOpacity onPress={openScanner} style={styles.barcodeBtn}>
                <Ionicons name="barcode-outline" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            {scanning && (
              <View style={styles.scannerContainer}>
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr'] }}
                  onBarcodeScanned={handleBarcode}
                />
                <TouchableOpacity style={styles.cancelScan} onPress={() => setScanning(false)}>
                  <Text style={styles.cancelScanText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}

            <FlatList
              data={results}
              keyExtractor={i => i.id}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                query.length > 1 && !searching ? (
                  <Text style={styles.noResults}>No results for "{query}"</Text>
                ) : null
              }
              renderItem={({ item }) => (
              <TouchableOpacity style={styles.resultRow} onPress={() => handleSelect(item)}>
                <View style={styles.resultInfo}>
                  <Text style={styles.resultName} numberOfLines={1}>
                    {item.name}
                    {item.brand ? <Text style={styles.brand}> · {item.brand}</Text> : null}
                  </Text>
                  <Text style={styles.resultMeta}>
                    {item.calories_per_100g} kcal · P:{item.protein_per_100g}g  C:{item.carbs_per_100g}g  F:{item.fat_per_100g}g per 100g
                  </Text>
                </View>
                <View style={[
                  styles.sourceBadge,
                  item.source === 'usda'          && styles.badgeUSDA,
                  item.source === 'openfoodfacts' && styles.badgeOFF,
                  item.source === 'recipe' && styles.badgeRecipe,
                  item.source === 'custom'        && styles.badgeCustom,
                ]}>
                  <Text style={styles.sourceBadgeText}>{sourceBadge(item.source)}</Text>
                </View>
              </TouchableOpacity>
            )}
            />
          </>
        ) : (
          <View style={styles.logForm}>
            {/* Selected food */}
            <View style={styles.selectedCard}>
              <Text style={styles.selectedName}>{selected.name}</Text>
              <Text style={styles.selectedPer}>per 100g: {selected.calories_per_100g} kcal</Text>
              <TouchableOpacity onPress={() => setSelected(null)} style={styles.changeBtn}>
                <Text style={styles.changeBtnText}>Change food</Text>
              </TouchableOpacity>
            </View>

            {/* Weight input */}
            <Text style={styles.fieldLabel}>Amount (grams)</Text>
            <TextInput
              style={styles.weightInput}
              value={weight}
              onChangeText={setWeight}
              keyboardType="numeric"
              placeholder="100"
              placeholderTextColor={colors.textDim}
              autoFocus
            />

            {/* Macro preview */}
            {previewMacros && (
              <View style={styles.preview}>
                <View style={styles.previewStat}>
                  <Text style={styles.previewVal}>{previewMacros.cal}</Text>
                  <Text style={styles.previewLabel}>kcal</Text>
                </View>
                <View style={styles.previewStat}>
                  <Text style={styles.previewVal}>{previewMacros.pro}g</Text>
                  <Text style={styles.previewLabel}>protein</Text>
                </View>
                <View style={styles.previewStat}>
                  <Text style={styles.previewVal}>{previewMacros.carb}g</Text>
                  <Text style={styles.previewLabel}>carbs</Text>
                </View>
                <View style={styles.previewStat}>
                  <Text style={styles.previewVal}>{previewMacros.fat}g</Text>
                  <Text style={styles.previewLabel}>fat</Text>
                </View>
              </View>
            )}

            {/* Confidence */}
            <Text style={styles.fieldLabel}>Logging confidence</Text>
            <View style={styles.confRow}>
              {(['high', 'medium', 'low'] as const).map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.confBtn, confidence === c && styles.confBtnActive]}
                  onPress={() => setConfidence(c)}
                >
                  <Text style={[styles.confBtnText, confidence === c && styles.confBtnTextActive]}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.logBtn, logging && styles.disabled]}
              onPress={handleLog}
              disabled={logging}
            >
              {logging
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.logBtnText}>Add to diary</Text>
              }
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
      </SafeAreaView>
      </Modal>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    
  modal:           { flex: 1, backgroundColor: colors.bg },
  modalHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle:      { color: colors.text, fontSize: 18, fontWeight: '700' },
  searchRow:       { flexDirection: 'row', alignItems: 'center', margin: spacing.lg, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  searchIcon:      { marginRight: spacing.sm },
  searchInput:     { flex: 1, color: colors.text, fontSize: 15, paddingVertical: spacing.md },
  noResults:       { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl },
  resultRow:       { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  resultInfo:      { flex: 1 },
  resultName:      { color: colors.text, fontSize: 14, fontWeight: '500' },
  resultMeta:      { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  customBadge:     { backgroundColor: '#6C63FF22', borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 },
  customBadgeText: { color: colors.primary, fontSize: 11 },
  logForm:         { padding: spacing.lg, gap: spacing.md },
  selectedCard:    { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  selectedName:    { color: colors.text, fontSize: 16, fontWeight: '600' },
  selectedPer:     { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  changeBtn:       { marginTop: spacing.sm },
  changeBtnText:   { color: colors.primary, fontSize: 13 },
  fieldLabel:      { color: colors.textMuted, fontSize: 13 },
  weightInput:     { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  preview:         { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.primary + '44' },
  previewStat:     { flex: 1, alignItems: 'center' },
  previewVal:      { color: colors.primary, fontSize: 16, fontWeight: '700' },
  previewLabel:    { color: colors.textMuted, fontSize: 11 },
  confRow:         { flexDirection: 'row', gap: spacing.sm },
  confBtn:         { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center' },
  confBtnActive:   { borderColor: colors.primary, backgroundColor: '#6C63FF22' },
  confBtnText:     { color: colors.textMuted, fontSize: 13 },
  confBtnTextActive:{ color: colors.primary, fontWeight: '600' },
  logBtn:          { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  logBtnText:      { color: '#fff', fontWeight: '700', fontSize: 16 },
  disabled:        { opacity: 0.6 },
  brand:           { color: colors.textDim, fontSize: 12 },
  sourceBadge:     { borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2, minWidth: 40, alignItems: 'center' },
  badgeUSDA:       { backgroundColor: colors.success + '33' },
  badgeOFF:        { backgroundColor: colors.warning + '33' },
  badgeCustom:     { backgroundColor: colors.primary + '22' },
  badgeRecipe:     { backgroundColor: colors.primary + '33' },
  sourceBadgeText: { fontSize: 10, fontWeight: '600', color: '#aaa' },
  barcodeBtn:       { padding: spacing.xs },
  scannerContainer: { height: 280, margin: spacing.lg, borderRadius: radius.lg, overflow: 'hidden', position: 'relative' },
  cancelScan:       { position: 'absolute', bottom: spacing.md, alignSelf: 'center', backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  cancelScanText:   { color: colors.text, fontWeight: '600' },
  });
}
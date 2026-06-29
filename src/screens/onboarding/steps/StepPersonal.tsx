import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { colors, spacing, radius } from '../../../constants/theme';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { useTheme } from '../../../hooks/useTheme';

export default function StepPersonal({ onNext }: { onNext: () => void }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { data, setField } = useOnboardingStore();

  const validate = () => {
    if (!data.name)       return Alert.alert('Required', 'Please enter your name');
    if (!data.age)        return Alert.alert('Required', 'Please enter your age');
    if (!data.sex)        return Alert.alert('Required', 'Please select your sex');
    if (!data.height_cm)  return Alert.alert('Required', 'Please enter your height');
    if (!data.weight_kg)  return Alert.alert('Required', 'Please enter your weight');
    onNext();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Your name</Text>
      <TextInput style={styles.input} value={data.name} onChangeText={v => setField('name', v)}
        placeholder="Full name" placeholderTextColor={colors.textDim} />

      <Text style={styles.label}>Age</Text>
      <TextInput style={styles.input} value={data.age} onChangeText={v => setField('age', v)}
        placeholder="Years" placeholderTextColor={colors.textDim} keyboardType="numeric" />

      <Text style={styles.label}>Sex</Text>
      <View style={styles.optionRow}>
        {(['male', 'female'] as const).map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.option, data.sex === s && styles.optionActive]}
            onPress={() => setField('sex', s)}
          >
            <Text style={[styles.optionText, data.sex === s && styles.optionTextActive]}>
              {s === 'male' ? '♂ Male' : '♀ Female'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Height (cm)</Text>
      <TextInput style={styles.input} value={data.height_cm} onChangeText={v => setField('height_cm', v)}
        placeholder="e.g. 175" placeholderTextColor={colors.textDim} keyboardType="numeric" />

      <Text style={styles.label}>Weight (kg)</Text>
      <TextInput style={styles.input} value={data.weight_kg} onChangeText={v => setField('weight_kg', v)}
        placeholder="e.g. 75" placeholderTextColor={colors.textDim} keyboardType="numeric" />

      <TouchableOpacity style={styles.nextBtn} onPress={validate}>
        <Text style={styles.nextBtnText}>Continue →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function makeStyles(colors: any) {
    return StyleSheet.create({
  container:       { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  label:           { color: colors.textMuted, fontSize: 13, marginBottom: 2, marginTop: spacing.sm },
  input:           { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 15 },
  optionRow:       { flexDirection: 'row', gap: spacing.sm },
  option:          { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  optionActive:    { borderColor: colors.primary, backgroundColor: '#6C63FF22' },
  optionText:      { color: colors.textMuted, fontSize: 15 },
  optionTextActive:{ color: colors.primary, fontWeight: '600' },
  nextBtn:         { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  nextBtnText:     { color: '#fff', fontWeight: '600', fontSize: 16 },
});
}
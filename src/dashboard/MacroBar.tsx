import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, radius } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

interface Props { label: string; consumed: number; target: number; color: string; }

export default function MacroBar({ label, consumed, target, color }: Props) {
  const { colors } = useTheme();
  const pct  = Math.min(consumed / (target || 1), 1);
  const over = consumed > target;
  const styles = makeStyles(colors);

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.values}>
          {Math.round(consumed)}
          <Text style={styles.target}> / {target}g</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: over ? colors.danger : color }]} />
      </View>
    </View>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    container: { gap: 4 },
    row:       { flexDirection: 'row', justifyContent: 'space-between' },
    label:     { color: colors.textMuted, fontSize: 13 },
    values:    { color: colors.text, fontSize: 13, fontWeight: '500' },
    target:    { color: colors.textMuted, fontWeight: '400' },
    track:     { height: 6, backgroundColor: colors.border, borderRadius: radius.sm, overflow: 'hidden' },
    fill:      { height: '100%', borderRadius: radius.sm },
  });
}
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../constants/theme';

interface Props {
  consumed: number;
  target:   number;
}

export default function CalorieRing({ consumed, target }: Props) {
  const size       = 180;
  const stroke     = 14;
  const radius     = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress   = Math.min(consumed / (target || 1), 1);
  const offset     = circumference * (1 - progress);
  const remaining  = Math.max(target - consumed, 0);
  const over       = consumed > target;

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        {/* Track */}
        <Circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke={colors.border} strokeWidth={stroke}
          fill="none"
        />
        {/* Progress */}
        <Circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke={over ? colors.danger : colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.remaining, over && { color: colors.danger }]}>
          {over ? '+' + (consumed - target) : remaining}
        </Text>
        <Text style={styles.label}>{over ? 'over' : 'remaining'}</Text>
        <Text style={styles.consumed}>{consumed} / {target} kcal</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  center:    { position: 'absolute', alignItems: 'center' },
  remaining: { color: colors.text, fontSize: 32, fontWeight: '700' },
  label:     { color: colors.textMuted, fontSize: 13 },
  consumed:  { color: colors.textDim, fontSize: 11, marginTop: 4 },
});
import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Circle, Text as SvgText } from 'react-native-svg';
import { spacing } from '../constants/theme';
import { WeightEntry } from '../types';
import { useTheme } from '../hooks/useTheme';

interface Props { data: WeightEntry[] }

const W = Dimensions.get('window').width - 64;
const H = 100;
const PAD = 8;

export default function WeightChart({ data }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  if (data.length < 2) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Log at least 2 weigh-ins to see your trend</Text>
      </View>
    );
  }
  const weights = data.map(d => d.weight_kg);
  const minW    = Math.min(...weights) - 0.5;
  const maxW    = Math.max(...weights) + 0.5;
  const range   = maxW - minW || 1;

  const points = data.map((d, i) => {
    const x = PAD + (i / (data.length - 1)) * (W - PAD * 2);
    const y = H - PAD - ((d.weight_kg - minW) / range) * (H - PAD * 2);
    return { x, y, d };
  });

  const polyPoints = points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <View>
      <Svg width={W} height={H}>
        <Polyline
          points={polyPoints}
          fill="none"
          stroke={colors.primary}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={3} fill={colors.primary} />
        ))}
        {/* First and last labels */}
        <SvgText x={points[0].x} y={H} fontSize="10" fill={colors.textDim} textAnchor="middle">
          {data[0].date.slice(5)}
        </SvgText>
        <SvgText x={points[points.length-1].x} y={H} fontSize="10" fill={colors.textDim} textAnchor="middle">
          {data[data.length-1].date.slice(5)}
        </SvgText>
      </Svg>

      {/* Latest weight */}
      <View style={styles.latest}>
        <Text style={styles.latestWeight}>{data[data.length - 1].weight_kg} kg</Text>
        {data.length >= 2 && (
          <Text style={[
            styles.delta,
            { color: data[data.length-1].weight_kg < data[0].weight_kg ? colors.success : colors.danger }
          ]}>
            {(data[data.length-1].weight_kg - data[0].weight_kg > 0 ? '+' : '')}
            {(data[data.length-1].weight_kg - data[0].weight_kg).toFixed(1)} kg this week
          </Text>
        )}
      </View>
    </View>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    empty:        { alignItems: 'center', paddingVertical: spacing.lg },
    emptyText:    { color: colors.textMuted, fontSize: 13 },
    latest:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
    latestWeight: { color: colors.text, fontSize: 16, fontWeight: '600' },
    delta:        { fontSize: 13 },
  });
}
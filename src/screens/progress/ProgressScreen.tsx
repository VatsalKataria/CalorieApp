import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TextInput, TouchableOpacity, RefreshControl, Alert,
  ActivityIndicator, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline, Circle, Text as SvgText } from 'react-native-svg';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { weightService } from '../../services/weight';
import { adaptiveEngine } from '../../services/adaptive';
import { WeightEntry } from '../../types';
import { supabase } from '../../services/supabase';

const W = Dimensions.get('window').width - 48;

export default function ProgressScreen() {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [entries, setEntries] = useState<WeightEntry[]>([]);
  const [userId,     setUserId]     = useState('');
  const [loading,    setLoading]    = useState(true);
  const [weight,     setWeight]     = useState('');
  const [logging,    setLogging]    = useState(false);
  const [running,    setRunning]    = useState(false);
  const [result,     setResult]     = useState<any>(null);
  const [range,      setRange]      = useState<30 | 60 | 90>(30);

  const today = new Date().toISOString().split('T')[0];

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const h = await weightService.getHistory(user.id, range);
      setEntries(h);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  const handleLog = async () => {
    const w = parseFloat(weight);
    if (!w || w <= 0 || w > 500) return Alert.alert('Error', 'Enter a valid weight');
    try {
      setLogging(true);
      await weightService.logWeight(userId, w, today);
      setWeight('');
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLogging(false);
    }
  };

  const handleRunEngine = async () => {
    try {
      setRunning(true);
      const r = await adaptiveEngine.runForUser(userId);
      setResult(r);
      if (r?.shouldAdjust) {
        Alert.alert(
          '🧠 Calories adjusted',
          `${r.newCalories - r.change} → ${r.newCalories} kcal\n\n${r.reason}`,
        );
        await load();
      } else {
        Alert.alert('✅ On track', r?.reason ?? 'Keep logging consistently for the engine to adapt your targets.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleDelete = (entry: WeightEntry) => {
    Alert.alert('Delete entry', `Remove ${entry.weight_kg} kg on ${entry.date}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await weightService.deleteEntry(entry.id);
        await load();
      }},
    ]);
  };

  // Chart
  const chartData = entries.slice(-range);
  const rollingAvgs = weightService.getRollingAverages(chartData);
  const trend = weightService.getWeeklyTrend(entries);

  const allWeights = chartData.map(e => e.weight_kg);
  const minW = allWeights.length ? Math.min(...allWeights) - 1 : 60;
  const maxW = allWeights.length ? Math.max(...allWeights) + 1 : 80;
  const wRange = maxW - minW || 1;
  const H = 160;
  const PAD = 16;

  const toX = (i: number, len: number) => PAD + (i / Math.max(len - 1, 1)) * (W - PAD * 2);
  const toY = (w: number) => H - PAD - ((w - minW) / wRange) * (H - PAD * 2);

  const rawPoints  = chartData.map((e, i) => `${toX(i, chartData.length)},${toY(e.weight_kg)}`).join(' ');
  const avgPoints  = rollingAvgs.map((a, i) => `${toX(i, rollingAvgs.length)},${toY(a.avg)}`).join(' ');

  const latest = entries[entries.length - 1];
  const first  = entries[0];
  const totalChange = latest && first ? latest.weight_kg - first.weight_kg : null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Weight tracking</Text>

        {/* Log weight */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Log today's weight</Text>
          <View style={styles.logRow}>
            <TextInput
              style={styles.weightInput}
              value={weight}
              onChangeText={setWeight}
              placeholder={latest ? String(latest.weight_kg) : '75.0'}
              placeholderTextColor={colors.textDim}
              keyboardType="numeric"
            />
            <Text style={styles.unit}>kg</Text>
            <TouchableOpacity
              style={[styles.logBtn, logging && styles.disabled]}
              onPress={handleLog}
              disabled={logging}
            >
              {logging
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.logBtnText}>Log</Text>
              }
            </TouchableOpacity>
          </View>
          {latest && (
            <Text style={styles.lastLogged}>
              Last: {latest.weight_kg} kg on {latest.date}
            </Text>
          )}
        </View>

        {/* Stats row */}
        {entries.length > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statVal}>{latest?.weight_kg ?? '—'}</Text>
              <Text style={styles.statLabel}>Current (kg)</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={[
                styles.statVal,
                { color: trend === null ? colors.text : trend < 0 ? colors.success : colors.danger }
              ]}>
                {trend !== null ? (trend > 0 ? '+' : '') + trend : '—'}
              </Text>
              <Text style={styles.statLabel}>kg/week trend</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={[
                styles.statVal,
                { color: totalChange === null ? colors.text : totalChange < 0 ? colors.success : colors.danger }
              ]}>
                {totalChange !== null ? (totalChange > 0 ? '+' : '') + totalChange.toFixed(1) : '—'}
              </Text>
              <Text style={styles.statLabel}>Total change</Text>
            </View>
          </View>
        )}

        {/* Chart */}
        <View style={styles.card}>
          <View style={styles.chartHeader}>
            <Text style={styles.cardTitle}>Weight chart</Text>
            <View style={styles.rangeRow}>
              {([30, 60, 90] as const).map(r => (
                <TouchableOpacity
                  key={r}
                  style={[styles.rangeBtn, range === r && styles.rangeBtnActive]}
                  onPress={() => setRange(r)}
                >
                  <Text style={[styles.rangeBtnText, range === r && styles.rangeBtnTextActive]}>
                    {r}d
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {chartData.length < 2 ? (
            <Text style={styles.emptyChart}>Log at least 2 entries to see your chart</Text>
          ) : (
            <Svg width={W} height={H}>
              {/* Raw data (faint) */}
              <Polyline points={rawPoints} fill="none" stroke={colors.primary} strokeWidth="1" opacity="0.3" />
              {/* Rolling average (solid) */}
              <Polyline points={avgPoints} fill="none" stroke={colors.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              {/* Dots for each actual entry */}
              {chartData.map((e, i) => (
                <Circle key={i} cx={toX(i, chartData.length)} cy={toY(e.weight_kg)} r={2.5} fill={colors.primary} opacity={0.6} />
              ))}
              {/* First / last labels */}
              <SvgText x={toX(0, chartData.length)} y={H} fontSize="9" fill={colors.textDim} textAnchor="middle">
                {chartData[0].date.slice(5)}
              </SvgText>
              <SvgText x={toX(chartData.length - 1, chartData.length)} y={H} fontSize="9" fill={colors.textDim} textAnchor="end">
                {chartData[chartData.length - 1].date.slice(5)}
              </SvgText>
            </Svg>
          )}

          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.primary, opacity: 0.4 }]} />
              <Text style={styles.legendText}>Daily</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
              <Text style={styles.legendText}>7-day average</Text>
            </View>
          </View>
        </View>

        {/* Adaptive engine */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🧠 Adaptive engine</Text>
          <Text style={styles.engineDesc}>
            The engine analyses your weight trend vs your goal rate and adjusts your calorie target if needed. Run it after 3+ weeks of consistent logging.
          </Text>
          {entries.length < 14 && (
            <Text style={styles.engineWarning}>
              ⚠️ Need at least 2 weeks of weigh-ins to run the engine ({entries.length} logged so far).
            </Text>
          )}
          <TouchableOpacity
            style={[styles.engineBtn, (running || entries.length < 14) && styles.disabled]}
            onPress={handleRunEngine}
            disabled={running || entries.length < 14}
          >
            {running
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.engineBtnText}>Run adaptive engine</Text>
            }
          </TouchableOpacity>
        </View>

        {/* History list */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>History</Text>
          {entries.length === 0 ? (
            <Text style={styles.emptyChart}>No entries yet</Text>
          ) : (
            [...entries].reverse().slice(0, 14).map(e => (
              <TouchableOpacity key={e.id} style={styles.historyRow} onLongPress={() => handleDelete(e)}>
                <Text style={styles.historyDate}>{e.date}</Text>
                <Text style={styles.historyWeight}>{e.weight_kg} kg</Text>
                <Text style={styles.historyType}>{e.check_in_type}</Text>
              </TouchableOpacity>
            ))
          )}
          {entries.length > 14 && (
            <Text style={styles.moreText}>+{entries.length - 14} more entries</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({

    safe:               { flex: 1, backgroundColor: colors.bg },
    container:          { padding: spacing.lg, gap: spacing.md, paddingBottom: 80 },
    title:              { color: colors.text, fontSize: 24, fontWeight: '700' },
    card:               { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
    cardTitle:          { color: colors.textMuted, fontSize: 13, fontWeight: '500' },
    logRow:             { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    weightInput:        { flex: 1, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
    unit:               { color: colors.textMuted, fontSize: 16 },
    logBtn:             { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
    logBtnText:         { color: '#fff', fontWeight: '700', fontSize: 15 },
    disabled:           { opacity: 0.5 },
    lastLogged:         { color: colors.textDim, fontSize: 12 },
    statsRow:           { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
    stat:               { flex: 1, alignItems: 'center', padding: spacing.md },
    statVal:            { color: colors.text, fontSize: 20, fontWeight: '700' },
    statLabel:          { color: colors.textMuted, fontSize: 11, marginTop: 2, textAlign: 'center' },
    statDivider:        { width: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
    chartHeader:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    rangeRow:           { flexDirection: 'row', gap: spacing.xs },
    rangeBtn:           { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border },
    rangeBtnActive:     { borderColor: colors.primary, backgroundColor: '#6C63FF22' },
    rangeBtnText:       { color: colors.textMuted, fontSize: 12 },
    rangeBtnTextActive: { color: colors.primary },
    emptyChart:         { color: colors.textMuted, fontSize: 13, textAlign: 'center', paddingVertical: spacing.lg },
    legend:             { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.xs },
    legendItem:         { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    legendDot:          { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
    legendText:         { color: colors.textMuted, fontSize: 11 },
    engineDesc:         { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
    engineWarning:      { color: colors.warning, fontSize: 12 },
    engineBtn:          { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
    engineBtnText:      { color: '#fff', fontWeight: '600', fontSize: 15 },
    historyRow:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
    historyDate:        { color: colors.textMuted, fontSize: 13, flex: 1 },
    historyWeight:      { color: colors.text, fontSize: 15, fontWeight: '600', flex: 1, textAlign: 'center' },
    historyType:        { color: colors.textDim, fontSize: 11, flex: 1, textAlign: 'right' },
    moreText:           { color: colors.textDim, fontSize: 12, textAlign: 'center', paddingTop: spacing.sm },
  });
}
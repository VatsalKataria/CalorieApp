import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Polyline, Circle } from 'react-native-svg';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { phaseReportService, PhaseReport } from '../../services/phaseReport';
import { supabase } from '../../services/supabase';

interface Props {
  navigation: any;
  route: { params: { goalId: string } };
}

const GOAL_LABELS: Record<string, string> = {
  fat_loss:      '🔥 Fat loss',
  lean_bulk:     '💪 Lean bulk',
  maintenance:   '⚖️ Maintenance',
  recomposition: '🔄 Recomp',
  custom:        '🎯 Custom',
};

const W = Dimensions.get('window').width - 80;

export default function PhaseReportScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [report,  setReport]  = useState<PhaseReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      try {
        const r = await phaseReportService.generate(route.params.goalId, user.id);
        setReport(r);
      } finally {
        setLoading(false);
      }
    })();
  }, [route.params.goalId]);

  if (loading || !report) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      </SafeAreaView>
    );
  }

  const { goal, startWeight, endWeight, weightChange, startBodyFat, endBodyFat, bodyFatChange,
    durationDays, weightHistory, adjustments, avgCaloriesLogged, loggedDaysCount } = report;

  const isFatLoss = goal.type === 'fat_loss';
  const goodDirection = weightChange !== null && (
    (isFatLoss && weightChange < 0) || (goal.type === 'lean_bulk' && weightChange > 0)
  );

  // Mini chart
  const H = 80, PAD = 8;
  const weights = weightHistory.map(w => w.weight_kg);
  const minW = weights.length ? Math.min(...weights) - 0.5 : 0;
  const maxW = weights.length ? Math.max(...weights) + 0.5 : 1;
  const range = maxW - minW || 1;
  const toX = (i: number) => PAD + (i / Math.max(weightHistory.length - 1, 1)) * (W - PAD * 2);
  const toY = (w: number) => H - PAD - ((w - minW) / range) * (H - PAD * 2);
  const points = weightHistory.map((w, i) => `${toX(i)},${toY(w.weight_kg)}`).join(' ');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color={colors.textMuted} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Phase report</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>🎉</Text>
          <Text style={styles.heroTitle}>{GOAL_LABELS[goal.type] ?? goal.type} complete</Text>
          <Text style={styles.heroSub}>{durationDays} days · started {goal.start_date}</Text>
        </View>

        {/* Weight summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weight</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statVal}>{startWeight ?? '—'}</Text>
              <Text style={styles.statLabel}>start (kg)</Text>
            </View>
            <Ionicons name="arrow-forward" size={16} color={colors.textDim} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>{endWeight ?? '—'}</Text>
              <Text style={styles.statLabel}>end (kg)</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={[
                styles.statVal,
                weightChange !== null && { color: goodDirection ? colors.success : colors.warning }
              ]}>
                {weightChange !== null ? (weightChange > 0 ? '+' : '') + weightChange : '—'}
              </Text>
              <Text style={styles.statLabel}>total change</Text>
            </View>
          </View>

          {weightHistory.length >= 2 && (
            <Svg width={W} height={H} style={{ marginTop: spacing.md }}>
              <Polyline points={points} fill="none" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <Circle cx={toX(0)} cy={toY(weightHistory[0].weight_kg)} r={3} fill={colors.primary} />
              <Circle cx={toX(weightHistory.length - 1)} cy={toY(weightHistory[weightHistory.length - 1].weight_kg)} r={3} fill={colors.primary} />
            </Svg>
          )}
        </View>

        {/* Body fat (if tracked) */}
        {(startBodyFat !== null || endBodyFat !== null) && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Body fat</Text>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statVal}>{startBodyFat ?? '—'}%</Text>
                <Text style={styles.statLabel}>start</Text>
              </View>
              <Ionicons name="arrow-forward" size={16} color={colors.textDim} />
              <View style={styles.stat}>
                <Text style={styles.statVal}>{endBodyFat ?? '—'}%</Text>
                <Text style={styles.statLabel}>end</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={[
                  styles.statVal,
                  bodyFatChange !== null && { color: bodyFatChange < 0 ? colors.success : colors.warning }
                ]}>
                  {bodyFatChange !== null ? (bodyFatChange > 0 ? '+' : '') + bodyFatChange : '—'}%
                </Text>
                <Text style={styles.statLabel}>change</Text>
              </View>
            </View>
          </View>
        )}

        {/* Calorie target + adherence */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Calories & adherence</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statVal}>{goal.calorie_target ?? '—'}</Text>
              <Text style={styles.statLabel}>final target</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>{avgCaloriesLogged ?? '—'}</Text>
              <Text style={styles.statLabel}>avg logged</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>{loggedDaysCount}/{durationDays}</Text>
              <Text style={styles.statLabel}>days logged</Text>
            </View>
          </View>
        </View>

        {/* Adaptive engine history */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🧠 Adaptive engine — {adjustments.length} adjustment{adjustments.length !== 1 ? 's' : ''}</Text>
          {adjustments.length === 0 ? (
            <Text style={styles.emptyText}>No adjustments were made during this phase.</Text>
          ) : (
            adjustments.map(adj => (
              <View key={adj.id} style={styles.adjRow}>
                <Text style={styles.adjChange}>
                  {adj.previous_calories} → {adj.new_calories} kcal
                  <Text style={{ color: adj.change < 0 ? colors.danger : colors.success }}>
                    {' '}({adj.change > 0 ? '+' : ''}{adj.change})
                  </Text>
                </Text>
                <Text style={styles.adjReason}>{adj.reason}</Text>
                <Text style={styles.adjDate}>{new Date(adj.created_at).toLocaleDateString()}</Text>
              </View>
            ))
          )}
        </View>

        <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.popToTop()}>
          <Text style={styles.doneBtnText}>Done</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors: any) {
  return StyleSheet.create({
    safe:        { flex: 1, backgroundColor: colors.bg },
    center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
    headerTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
    container:   { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
    hero:        { alignItems: 'center', paddingVertical: spacing.lg, gap: 4 },
    heroEmoji:   { fontSize: 40 },
    heroTitle:   { color: colors.text, fontSize: 20, fontWeight: '700' },
    heroSub:     { color: colors.textMuted, fontSize: 13 },
    card:        { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    cardTitle:   { color: colors.textMuted, fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
    statsRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    stat:        { alignItems: 'center', flex: 1 },
    statVal:     { color: colors.text, fontSize: 18, fontWeight: '700' },
    statLabel:   { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    statDivider: { width: 1, height: 30, backgroundColor: colors.border },
    emptyText:   { color: colors.textDim, fontSize: 13 },
    adjRow:      { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: spacing.sm, gap: 2 },
    adjChange:   { color: colors.text, fontSize: 14, fontWeight: '600' },
    adjReason:   { color: colors.textMuted, fontSize: 12, fontStyle: 'italic', lineHeight: 17 },
    adjDate:     { color: colors.textDim, fontSize: 11 },
    doneBtn:     { backgroundColor: colors.primary, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginTop: spacing.sm },
    doneBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  });
}
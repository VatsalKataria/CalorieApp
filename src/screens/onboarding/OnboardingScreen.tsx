import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '../../constants/theme';
import { useOnboardingStore } from '../../store/onboardingStore';
import StepPersonal    from './steps/StepPersonal';
import StepBody        from './steps/StepBody';
import StepGoal        from './steps/StepGoal';
import StepActivity    from './steps/StepActivity';
import StepDiet        from './steps/StepDiet';
import StepResults     from './steps/StepResults';
import { useTheme } from '../../hooks/useTheme';

const STEPS = ['Personal', 'Body', 'Goal', 'Activity', 'Diet', 'Your plan'];

interface Props {
  onComplete?: () => void;
}

export default function OnboardingScreen({ onComplete }: Props) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { step, setStep } = useOnboardingStore();

  const goNext = () => setStep(Math.min(step + 1, STEPS.length - 1));
  const goBack = () => setStep(Math.max(step - 1, 0));

  const renderStep = () => {
    switch (step) {
      case 0: return <StepPersonal onNext={goNext} />;
      case 1: return <StepBody     onNext={goNext} />;
      case 2: return <StepGoal     onNext={goNext} />;
      case 3: return <StepActivity onNext={goNext} />;
      case 4: return <StepDiet     onNext={goNext} />;
      case 5: return <StepResults  onComplete={onComplete} />;
      default: return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Progress bar */}
      <View style={styles.progressRow}>
        {step > 0 && (
          <TouchableOpacity onPress={goBack} style={styles.backBtn}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
        )}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${((step + 1) / STEPS.length) * 100}%` }]} />
        </View>
        <Text style={styles.stepLabel}>{step + 1}/{STEPS.length}</Text>
      </View>

      <Text style={styles.stepName}>{STEPS[step]}</Text>

      <View style={styles.content}>
        {renderStep()}
      </View>
    </SafeAreaView>
  );
}

function makeStyles(colors: any) {
    return StyleSheet.create({
  container:    { flex: 1, backgroundColor: colors.bg },
  progressRow:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.sm },
  backBtn:      { padding: spacing.xs },
  backText:     { color: colors.primary, fontSize: 22 },
  progressTrack:{ flex: 1, height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  stepLabel:    { color: colors.textMuted, fontSize: 12, minWidth: 30, textAlign: 'right' },
  stepName:     { color: colors.text, fontSize: 22, fontWeight: '700', paddingHorizontal: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.sm },
  content:      { flex: 1 },
});
}
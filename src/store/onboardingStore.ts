import { create } from 'zustand';
import { Sex, ActivityLevel, TrainingExperience, DietPreference, GoalType, GoalDifficulty } from '../types';

export interface OnboardingData {
  // Personal
  name: string;
  age: string;
  sex: Sex | '';
  height_cm: string;
  weight_kg: string;
  // Body
  body_fat_pct: string;
  // Goal
  goal_type: GoalType | '';
  goal_weight_kg: string;
  goal_body_fat_pct: string;
  goal_date: string;
  weekly_target_rate: string;
  difficulty: GoalDifficulty | '';
  // Activity
  activity_level: ActivityLevel | '';
  // Training
  training_experience: TrainingExperience | '';
  // Diet
  diet_preference: DietPreference | '';
}

interface OnboardingStore {
  data: OnboardingData;
  step: number;
  setField: <K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) => void;
  setStep: (step: number) => void;
  reset: () => void;
}

const initial: OnboardingData = {
  name: '', age: '', sex: '', height_cm: '', weight_kg: '',
  body_fat_pct: '',
  goal_type: '', goal_weight_kg: '', goal_body_fat_pct: '',
  goal_date: '', weekly_target_rate: '-0.5', difficulty: '',
  activity_level: '', training_experience: '', diet_preference: '',
};

export const useOnboardingStore = create<OnboardingStore>((set) => ({
  data: initial,
  step: 0,
  setField: (key, value) =>
    set((s) => ({ data: { ...s.data, [key]: value } })),
  setStep: (step) => set({ step }),
  reset: () => set({ data: initial, step: 0 }),
}));
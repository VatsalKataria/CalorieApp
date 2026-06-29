import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProfileScreen from '../screens/profile/ProfileScreen';
import NewGoalScreen from '../screens/profile/NewGoalScreen';
import PhaseReportScreen from '../screens/profile/PhaseReportScreen';

export type ProfileStackParamList = {
  ProfileHome:  undefined;
  NewGoal:      undefined;
  PhaseReport:  { goalId: string };
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="NewGoal" component={NewGoalScreen} options={{ presentation: 'modal' }} />
      <Stack.Screen name="PhaseReport" component={PhaseReportScreen} options={{ presentation: 'modal' }} />
    </Stack.Navigator>
  );
}
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator } from 'react-native';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import { useTheme } from '../hooks/useTheme';

export default function RootNavigator() {
  const { colors } = useTheme();
  const { session, initialized, setSession, setInitialized } = useAuthStore();
  const [profileComplete, setProfileComplete] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setInitialized(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setProfileComplete(null); return; }
    supabase
      .from('profiles')
      .select('age, sex, height_cm, weight_kg, activity_level')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        const complete = !!(data?.age && data?.sex && data?.height_cm && data?.weight_kg && data?.activity_level);
        setProfileComplete(complete);
      });
  }, [session]);

  if (!initialized || (session && profileComplete === null)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!session
        ? <AuthNavigator />
        : profileComplete
          ? <AppNavigator />
          : <OnboardingScreen onComplete={() => setProfileComplete(true)} />
      }
    </NavigationContainer>
  );
}
import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation';
import { useThemeStore } from './src/store/themeStore';
import { useTheme } from './src/hooks/useTheme';

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

export default function App() {
  const loadSaved = useThemeStore(s => s.loadSaved);

  useEffect(() => { loadSaved(); }, []);

  return (
    <SafeAreaProvider>
      <ThemedStatusBar />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
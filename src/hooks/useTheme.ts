import { useColorScheme } from 'react-native';
import { useThemeStore } from '../store/themeStore';
import { darkColors, lightColors } from '../constants/theme';

export function useTheme() {
  const { mode } = useThemeStore();
  const systemScheme = useColorScheme();

  const resolved = mode === 'system' ? (systemScheme ?? 'dark') : mode;
  const colors = resolved === 'light' ? lightColors : darkColors;

  return { colors, isDark: resolved === 'dark' };
}
import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export type ThemeMode = 'dark' | 'light' | 'system';

interface ThemeStore {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  loadSaved: () => Promise<void>;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  mode: 'dark',
  setMode: (mode) => {
    set({ mode });
    SecureStore.setItemAsync('theme_mode', mode).catch(() => {});
  },
  loadSaved: async () => {
    try {
      const saved = await SecureStore.getItemAsync('theme_mode');
      if (saved) set({ mode: saved as ThemeMode });
    } catch {}
  },
}));
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';

type SettingsState = {
  themeMode: ThemeMode;
  notificationsEnabled: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  resetSettings: () => void;
};

const initialState = {
  themeMode: 'system' as ThemeMode,
  notificationsEnabled: true,
};

/**
 * 应用设置（持久化到 AsyncStorage）。
 * 用法：
 *   const themeMode = useSettingsStore(state => state.themeMode);
 *   const setThemeMode = useSettingsStore(state => state.setThemeMode);
 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    set => ({
      ...initialState,
      setThemeMode: themeMode => set({ themeMode }),
      setNotificationsEnabled: notificationsEnabled =>
        set({ notificationsEnabled }),
      resetSettings: () => set(initialState),
    }),
    {
      name: 'feel/settings',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // 只持久化数据字段，函数不写入磁盘。
      partialize: state => ({
        themeMode: state.themeMode,
        notificationsEnabled: state.notificationsEnabled,
      }),
    },
  ),
);

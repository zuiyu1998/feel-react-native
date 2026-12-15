import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';
export type BackendMode = 'mock' | 'http';

/** 默认后端地址：Android 模拟器通过 10.0.2.2 访问宿主机 8080 端口。 */
export const DEFAULT_API_BASE_URL = 'http://10.0.2.2:8080/api/v1';

type SettingsState = {
  themeMode: ThemeMode;
  notificationsEnabled: boolean;
  backendMode: BackendMode;
  apiBaseUrl: string;
  setThemeMode: (mode: ThemeMode) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setBackendMode: (mode: BackendMode) => void;
  setApiBaseUrl: (url: string) => void;
  resetSettings: () => void;
};

const initialState = {
  themeMode: 'system' as ThemeMode,
  notificationsEnabled: true,
  backendMode: 'mock' as BackendMode,
  apiBaseUrl: DEFAULT_API_BASE_URL,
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
      setBackendMode: backendMode => set({ backendMode }),
      setApiBaseUrl: apiBaseUrl => set({ apiBaseUrl }),
      resetSettings: () => set(initialState),
    }),
    {
      name: 'feel/settings',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      // 只持久化数据字段，函数不写入磁盘。
      partialize: state => ({
        themeMode: state.themeMode,
        notificationsEnabled: state.notificationsEnabled,
        backendMode: state.backendMode,
        apiBaseUrl: state.apiBaseUrl,
      }),
    },
  ),
);

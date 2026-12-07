import { useColorScheme } from 'react-native';

import { useSettingsStore } from '../state/settingsStore';
import { darkTheme, lightTheme } from './theme';
import type { AppTheme } from './theme';

/**
 * 统一的主题入口：订阅系统的配色方案和 Zustand 里的用户偏好，
 * 组件只要调用 `useAppTheme()` 即可拿到当前颜色。
 */
export function useAppTheme(): AppTheme {
  const systemScheme = useColorScheme();
  const themeMode = useSettingsStore(state => state.themeMode);

  const isDark =
    themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';

  return isDark ? darkTheme : lightTheme;
}

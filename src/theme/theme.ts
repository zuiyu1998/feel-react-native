import { DarkTheme, DefaultTheme } from '@react-navigation/native';
import type { Theme } from '@react-navigation/native';

export type ThemeColors = {
  background: string;
  card: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryContrast: string;
  danger: string;
  warning: string;
  success: string;
};

export type AppTheme = {
  dark: boolean;
  colors: ThemeColors;
};

export const lightTheme: AppTheme = {
  dark: false,
  colors: {
    background: '#f4f6f9',
    card: '#ffffff',
    border: '#e2e6ec',
    text: '#14171c',
    textMuted: '#68707c',
    primary: '#2f6fed',
    primaryContrast: '#ffffff',
    danger: '#dc2626',
    warning: '#d97706',
    success: '#16a34a',
  },
};

export const darkTheme: AppTheme = {
  dark: true,
  colors: {
    background: '#0e1116',
    card: '#171b22',
    border: '#262c35',
    text: '#eef1f6',
    textMuted: '#98a2b0',
    primary: '#6f9bff',
    primaryContrast: '#08111f',
    danger: '#f87171',
    warning: '#fbbf24',
    success: '#4ade80',
  },
};

/** 把应用主题映射成 React Navigation 的 Theme，保证 toolbar/页面背景一致。 */
export function toNavigationTheme(theme: AppTheme): Theme {
  const base = theme.dark ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.card,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.danger,
    },
  };
}

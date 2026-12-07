import { focusManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

/**
 * React Native 没有浏览器的 window focus 事件，
 * 需要用 AppState 手动告诉 TanStack Query「应用是否在前台」，
 * 这样切回 App 时才会按需自动重新拉取过期数据。
 */
export function useQueryAppFocus(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      focusManager.setFocused(status === 'active');
    });

    return () => subscription.remove();
  }, []);
}

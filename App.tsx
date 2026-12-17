import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { StatusBar } from 'react-native';
import BootSplash from 'react-native-bootsplash';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from './src/api/queryClient';
import { useQueryAppFocus } from './src/api/useQueryAppFocus';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useSettingsStore } from './src/state/settingsStore';
import { useAppTheme } from './src/theme/useAppTheme';

function App() {
  useQueryAppFocus();
  const theme = useAppTheme();
  const navigationReadyRef = useRef(false);
  const hydrationDoneRef = useRef(useSettingsStore.persist.hasHydrated());
  const splashHiddenRef = useRef(false);

  /** 导航挂载完成且设置恢复完成后再隐藏原生启动屏（淡出）。 */
  const hideSplashWhenReady = () => {
    if (
      !navigationReadyRef.current ||
      !hydrationDoneRef.current ||
      splashHiddenRef.current
    ) {
      return;
    }
    splashHiddenRef.current = true;
    BootSplash.hide({ fade: true }).catch(() => {});
  };

  useEffect(() => {
    if (useSettingsStore.persist.hasHydrated()) {
      hydrationDoneRef.current = true;
      hideSplashWhenReady();
      return;
    }
    const unsubscribe = useSettingsStore.persist.onFinishHydration(() => {
      hydrationDoneRef.current = true;
      hideSplashWhenReady();
    });
    return unsubscribe;
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
        <RootNavigator
          onReady={() => {
            navigationReadyRef.current = true;
            hideSplashWhenReady();
          }}
        />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

export default App;

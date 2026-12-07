import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from './src/api/queryClient';
import { useQueryAppFocus } from './src/api/useQueryAppFocus';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAppTheme } from './src/theme/useAppTheme';

function App() {
  useQueryAppFocus();
  const theme = useAppTheme();

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
        <RootNavigator />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

export default App;

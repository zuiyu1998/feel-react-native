import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useMemo } from 'react';

import { Icon } from '../components/Icon';
import { ImpressionFeedScreen } from '../screens/ImpressionFeedScreen';
import { PersonDetailScreen } from '../screens/PersonDetailScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { toNavigationTheme } from '../theme/theme';
import { useAppTheme } from '../theme/useAppTheme';
import type { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

type TabBarIconProps = { focused: boolean; color: string; size: number };

// 定义在组件外：避免每次渲染都创建新组件，导致子树重挂载。
const feedTabIcon = ({ focused, color, size }: TabBarIconProps) => (
  <Icon
    color={color}
    name={focused ? 'newspaper' : 'newspaper-outline'}
    size={size}
  />
);

const settingsTabIcon = ({ focused, color, size }: TabBarIconProps) => (
  <Icon
    color={color}
    name={focused ? 'settings' : 'settings-outline'}
    size={size}
  />
);

function TabsNavigator() {
  const theme = useAppTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.card },
        headerTitleStyle: { color: theme.colors.text },
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: theme.colors.card,
          borderTopColor: theme.colors.border,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
      }}
    >
      <Tab.Screen
        component={ImpressionFeedScreen}
        name="Feed"
        options={{ title: '印象', tabBarIcon: feedTabIcon }}
      />
      <Tab.Screen
        component={SettingsScreen}
        name="Settings"
        options={{ title: '设置', tabBarIcon: settingsTabIcon }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const theme = useAppTheme();
  const navigationTheme = useMemo(() => toNavigationTheme(theme), [theme]);

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.card },
          headerTitleStyle: { color: theme.colors.text },
          headerTintColor: theme.colors.primary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen
          component={TabsNavigator}
          name="Tabs"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          component={PersonDetailScreen}
          name="PersonDetail"
          options={{ title: '第一印象', headerBackTitle: '返回' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

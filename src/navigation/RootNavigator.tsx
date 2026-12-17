import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useMemo } from 'react';

import { Icon } from '../components/Icon';
import { ActivityScreen } from '../screens/ActivityScreen';
import { ArticleDetailScreen } from '../screens/ArticleDetailScreen';
import { BadgeDetailScreen } from '../screens/BadgeDetailScreen';
import { CommunityDetailScreen } from '../screens/CommunityDetailScreen';
import { CommunityListScreen } from '../screens/CommunityListScreen';
import { CommunityManageScreen } from '../screens/CommunityManageScreen';
import { CommunityScreen } from '../screens/CommunityScreen';
import { CreateCommunityScreen } from '../screens/CreateCommunityScreen';
import { DevPanelScreen } from '../screens/DevPanelScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MyProfileScreen } from '../screens/MyProfileScreen';
import { PersonDetailScreen } from '../screens/PersonDetailScreen';
import { AskQuestionScreen } from '../screens/AskQuestionScreen';
import { QuestionDetailScreen } from '../screens/QuestionDetailScreen';
import { RecommendedScreen } from '../screens/RecommendedScreen';
import { WriteAnswerScreen } from '../screens/WriteAnswerScreen';
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { toNavigationTheme } from '../theme/theme';
import { useAppTheme } from '../theme/useAppTheme';
import type { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

type TabBarIconProps = { focused: boolean; color: string; size: number };

// 定义在组件外：避免每次渲染都创建新组件，导致子树重挂载。
const recommendedTabIcon = ({ focused, color, size }: TabBarIconProps) => (
  <Icon
    color={color}
    name={focused ? 'compass' : 'compass-outline'}
    size={size}
  />
);

const activityTabIcon = ({ focused, color, size }: TabBarIconProps) => (
  <Icon color={color} name={focused ? 'pulse' : 'pulse-outline'} size={size} />
);

const communityTabIcon = ({ focused, color, size }: TabBarIconProps) => (
  <Icon
    color={color}
    name={focused ? 'people' : 'people-outline'}
    size={size}
  />
);

const profileTabIcon = ({ focused, color, size }: TabBarIconProps) => (
  <Icon
    color={color}
    name={focused ? 'person' : 'person-outline'}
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
        component={RecommendedScreen}
        name="Recommended"
        options={{
          headerShown: false,
          title: '推荐',
          tabBarIcon: recommendedTabIcon,
        }}
      />
      <Tab.Screen
        component={ActivityScreen}
        name="Activity"
        options={{ title: '动态', tabBarIcon: activityTabIcon }}
      />
      <Tab.Screen
        component={CommunityScreen}
        name="Community"
        options={{
          title: '社区',
          tabBarIcon: communityTabIcon,
          headerShown: false,
        }}
      />
      <Tab.Screen
        component={MyProfileScreen}
        name="Profile"
        options={{
          headerShown: false,
          title: '我的',
          tabBarIcon: profileTabIcon,
        }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator({ onReady }: { onReady?: () => void } = {}) {
  const theme = useAppTheme();
  const navigationTheme = useMemo(() => toNavigationTheme(theme), [theme]);

  return (
    <NavigationContainer onReady={onReady} theme={navigationTheme}>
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
        <Stack.Screen
          component={ArticleDetailScreen}
          name="ArticleDetail"
          options={{ title: '作品', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={BadgeDetailScreen}
          name="BadgeDetail"
          options={{ title: '徽章详情', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={DevPanelScreen}
          name="DevPanel"
          options={{ title: '开发面板', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={CommunityListScreen}
          name="Communities"
          options={{ title: '社区列表', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={CommunityDetailScreen}
          name="CommunityDetail"
          options={{ title: '社区', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={CreateCommunityScreen}
          name="CreateCommunity"
          options={{ title: '创建社区', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={CommunityManageScreen}
          name="CommunityManage"
          options={{ title: '社区管理', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={SettingsScreen}
          name="Settings"
          options={{ title: '设置', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={LoginScreen}
          name="Login"
          options={{ title: '登录', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={RegisterScreen}
          name="Register"
          options={{ title: '注册', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={ResetPasswordScreen}
          name="ResetPassword"
          options={{ title: '重置密码', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={ChangePasswordScreen}
          name="ChangePassword"
          options={{ title: '修改密码', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={EditProfileScreen}
          name="EditProfile"
          options={{ title: '编辑资料', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={QuestionDetailScreen}
          name="QuestionDetail"
          options={{ title: '问题', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={AskQuestionScreen}
          name="AskQuestion"
          options={{ title: '提问', headerBackTitle: '返回' }}
        />
        <Stack.Screen
          component={WriteAnswerScreen}
          name="WriteAnswer"
          options={{ title: '写回答', headerBackTitle: '返回' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

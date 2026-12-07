import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type {
  CompositeScreenProps,
  NavigatorScreenParams,
} from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/** 根导航（栈）：底部 Tab 容器 + 详情页。 */
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  Details: { id: number; title: string };
};

/** 底部 Tab。 */
export type TabParamList = {
  Home: undefined;
  Settings: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

/** Tab 页面里同时拥有 Tab 与父级 Stack 的 navigation 类型，才能跳转到 Details。 */
export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    // 让 useNavigation() 在没有泛型参数时也能获得类型提示。
    interface RootParamList extends RootStackParamList {}
  }
}

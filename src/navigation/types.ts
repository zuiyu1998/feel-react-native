import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type {
  CompositeScreenProps,
  NavigatorScreenParams,
} from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/** 根导航（栈）：底部 Tab 容器 + 用户详情（第一印象）。 */
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  PersonDetail: { userId: string };
  ArticleDetail: { articleId: string };
  Communities: undefined;
  CommunityDetail: { communityId: string };
  CreateCommunity: undefined;
  CommunityManage: { communityId: string };
  QuestionDetail: { questionId: string };
  AskQuestion: undefined;
  WriteAnswer: { questionId: string };
  BadgeDetail: { grantId: string };
  DevPanel: undefined;
  Settings: undefined;
  Login: undefined;
  Register: undefined;
  ResetPassword: undefined;
  ChangePassword: undefined;
  EditProfile: undefined;
};

/** 底部 Tab。 */
export type TabParamList = {
  Recommended: undefined;
  Activity: undefined;
  Community: undefined;
  Profile: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

/** Tab 页面里同时拥有 Tab 与父级 Stack 的 navigation 类型。 */
export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

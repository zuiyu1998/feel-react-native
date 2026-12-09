# 路由

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，可作为实现与评审依据；状态规则见 [README.md](../README.md#文档状态)。

> 这份文档说明导航结构、怎么加页面、参数怎么传、类型为什么这样写。

## 结构

```
NavigationContainer（theme 随深浅色切换）
└── Stack  RootStackParamList
    ├── Tabs  headerShown: false
    │   └── Tab  TabParamList
    │       ├── Community  ← src/screens/CommunityScreen.tsx
    │       └── Profile    ← src/screens/MyProfileScreen.tsx
    ├── PersonDetail   params: { userId: string }
    ├── ArticleDetail  params: { articleId: string }
    ├── BadgeDetail    params: { grantId: string }
    ├── DevPanel       无参数（设置页进入）
    └── Settings       无参数（我的 → 齿轮）
```

- 导航器装配：[src/navigation/RootNavigator.tsx](../../src/navigation/RootNavigator.tsx)
- 参数类型：[src/navigation/types.ts](../../src/navigation/types.ts)

## 参数类型

```ts
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  PersonDetail: { userId: string };
  ArticleDetail: { articleId: string };
  BadgeDetail: { grantId: string };
  DevPanel: undefined;
  Settings: undefined;
};

export type TabParamList = {
  Recommended: undefined;
  Activity: undefined;
  Community: undefined;
  Profile: undefined;
};
```

`Tabs` 用 `NavigatorScreenParams<TabParamList>` 表达「这个栈页面里嵌了一个 Tab 导航」，这样既能
`navigate('Tabs', { screen: 'Profile' })`，也能在类型上约束 Tab 的子路由。

## 为什么有 `TabScreenProps`

Tab 页面（如 `CommunityScreen`）需要同时：

1. 拿到 Tab 的 `navigation`（切换 Tab 用）；
2. 跳转到父级 Stack 里的 `PersonDetail`。

所以用 `CompositeScreenProps` 把两层 props 合并：

```ts
export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;
```

页面里写 `const { navigation } = props`，`navigation.navigate('Details', { id, title })` 就能通过类型检查。
如果只用 `NativeStackScreenProps`，Tab 页面拿不到 `jumpTo`；只用 Tab props，则 `navigate('Details')` 会报错。

此外 `types.ts` 里做了全局增强：

```ts
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
```

这样 `useNavigation()` 不带泛型也有类型提示。

## 新增一个栈页面

1. 在 `RootStackParamList` 里加路由：
   ```ts
   export type RootStackParamList = {
     // ...
     Profile: { userId: string };
   };
   ```
2. 新建 `src/screens/ProfileScreen.tsx`：
   ```tsx
   export function ProfileScreen({
     route,
     navigation,
   }: RootStackScreenProps<'Profile'>) {
     return <Text>{route.params.userId}</Text>;
   }
   ```
3. 在 `RootNavigator.tsx` 注册：
   ```tsx
   <Stack.Screen
     component={ProfileScreen}
     name="Profile"
     options={{ title: '个人资料' }}
   />
   ```
4. 任意页面跳转：`navigation.navigate('Profile', { userId: '42' })`。

## 新增一个 Tab

```tsx
// 1) TabParamList 加一项
export type TabParamList = {
  Community: undefined;
  Settings: undefined;
  Favorites: undefined;
};

// 2) 定义在组件外（避免每次渲染生成新组件）
const favoritesTabIcon = ({ focused, color, size }: TabBarIconProps) => (
  <Icon color={color} name={focused ? 'star' : 'star-outline'} size={size} />
);

// 3) 注册
<Tab.Screen
  component={FavoritesScreen}
  name="Favorites"
  options={{ title: '收藏', tabBarIcon: favoritesTabIcon }}
/>;
```

## 传参建议

- 只传**可序列化、体积小**的数据（id、标题）。理由：React Navigation 会为状态恢复/深链序列化 params，
  传整个对象既慢又容易在恢复时丢字段。
- 详情页按 id 自己查数据（本项目 `usePersonDetail(userId)`）；社区成员列表只负责传 id。
- 需要刷新列表时用 `queryClient.invalidateQueries({ queryKey: impressionKeys.members() })`，不要靠 params 传回调。

## Header 定制

统一在 `RootNavigator.tsx` 的 `screenOptions` 里配置（背景色、标题色、返回色、阴影），
页面级差异写在单个 `Screen` 的 `options`：

```tsx
<Stack.Screen
  component={PersonDetailScreen}
  name="PersonDetail"
  options={{ title: '第一印象', headerBackTitle: '返回' }}
/>
```

## 深链（目前未启用）

需要时给 `NavigationContainer` 加 `linking`：

```tsx
const linking = {
  prefixes: ['feelrn://', 'https://example.com'],
  config: {
    screens: {
      Tabs: { screens: { Community: 'community', Settings: 'settings' } },
      PersonDetail: 'person/:userId',
    },
  },
};
```

`PersonDetail` 只需要 `userId`，做深链时可以直接从 URL 参数还原。

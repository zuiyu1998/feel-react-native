# UI、主题与图标

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，可作为实现与评审依据；状态规则见 [README.md](../README.md#文档状态)。

> 这份文档说明颜色怎么来、组件怎么复用、图标怎么加。

## 主题

### 色板

[src/theme/theme.ts](../../src/theme/theme.ts) 导出两个常量对象：

```ts
export type ThemeColors = {
  background: string; // 页面底色
  card: string; // 卡片 / 导航栏 / Tab 背景
  border: string; // 描边
  text: string; // 主文字
  textMuted: string; // 次要文字
  primary: string; // 主色
  primaryContrast: string; // 主色上的文字色
  danger: string; // 危险操作
  warning: string; // 收藏 / 提醒
  success: string; // 成功
};
```

新增颜色时两个主题都要补，否则 `AppTheme` 类型会报错（这是故意的，避免只改一半）。

### 读取主题

```tsx
const theme = useAppTheme();
<View style={{ backgroundColor: theme.colors.background }} />;
```

`useAppTheme()` 内部订阅：

1. `useColorScheme()` —— 系统深浅色；
2. `useSettingsStore(s => s.themeMode)` —— 用户在设置页选的 `system | light | dark`。

返回的是**常量对象**（`lightTheme` / `darkTheme`），引用稳定，可以直接放进 `useMemo` 依赖。

### 给 React Navigation

```ts
toNavigationTheme(theme); // 把 primary/background/card/text/border 映射进 Navigation 的 Theme
```

在 `RootNavigator` 里 `useMemo` 后传给 `NavigationContainer`，Tab 栏与 Stack header 跟着主题走；
单个导航器再通过 `screenOptions` 覆盖细节（如 `headerShadowVisible: false`）。

## 公共组件

| 组件         | 用途                     | 主要 props                                                                                                |
| ------------ | ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `Screen`     | 页面容器，统一背景色     | `children` / `style`                                                                                      |
| `AppButton`  | 按钮，支持三种变体与图标 | `label`、`onPress`、`variant: 'primary' \| 'danger' \| 'ghost'`、`icon`、`loading`、`disabled`            |
| `StateView`  | 加载 / 错误 / 空态占位   | `title`、`description`、`icon`、`loading`、`actionLabel`、`actionIcon`、`onAction`                        |
| `Icon`       | 图标统一入口             | `name`、`size`、`color`                                                                                   |
| `CoverImage` | 封面图 + 失败回退色块    | `color`、`uri`、`style`、`children`（基于 `react-native-fast-image` 10，`objectFit="cover"`，不可变缓存） |

> 社区成员行（`MemberRow`）目前是 `CommunityScreen` 的内部实现，不单独导出；
> 等 M1-B 引入文章卡片时再抽成公共组件。

约定：

- 组件只管展示，**不调用导航、不调用 query**；跳转和数据由页面传入回调。
- 需要主题色时在组件内部 `useAppTheme()`，不要从外面传一堆颜色。
- 组件文件名与组件名一致，`PascalCase.tsx`。

## 图标

### 用法

```tsx
import { Icon } from '../components/Icon';

<Icon
  name={focused ? 'newspaper' : 'newspaper-outline'}
  size={24}
  color={color}
/>;
```

`Icon` 的 `name` 类型是 `IoniconsIconName`（`keyof typeof glyphMap`），写错名字 `tsc` 直接报错，
不用等运行时才发现图标空白。Ionicons 共 1357 个图标。

### 为什么用 `/static`

`@react-native-vector-icons/*` v14 的默认入口是 **Expo 动态字体加载**（依赖 `globalThis.expo`）。
本项目是纯 RN 工程，用默认入口会抛：

```
Dynamic font loading not supported. Upgrade to latest expo and expo-font.
```

所以 [src/components/Icon.tsx](../../src/components/Icon.tsx) 固定从 `.../ionicons/static` 导入，
字体在构建期随原生工程带入。

### 原生侧

- Android：图标包的 gradle 任务 `copyFonts` 会把 `Ionicons.ttf` 拷进 AAR 的 `assets/fonts`，
  无需手工复制或改 `build.gradle`。
- iOS：podspec 的 `s.resources` 会把字体放进 bundle，但必须在 `Info.plist` 的 `UIAppFonts`
  登记文件名（本项目已加 `Ionicons.ttf`），然后 `bundle exec pod install`。
- 细节见 [native-setup.md](native-setup.md)。

### 再加一个图标集

```sh
npm i @react-native-vector-icons/material-design-icons
```

在 `Icon.tsx` 里补充包装（可以是第二个组件，也可以按需切换）：

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons/static';
import type { MaterialDesignIconsIconName } from '@react-native-vector-icons/material-design-icons/static';

export type IconName = IoniconsIconName | MaterialDesignIconsIconName;
```

Android 自动生效；iOS 记得把 `MaterialDesignIcons.ttf` 加进 `UIAppFonts`。
图标名可在 https://oblador.github.io/react-native-vector-icons/ 或
`node_modules/@react-native-vector-icons/<family>/glyphmaps/*.json` 里查。

## 样式约定

- 静态样式放 `StyleSheet.create`，动态颜色用内联对象的数组写法：
  ```tsx
  <Text style={[styles.title, { color: theme.colors.text }]}>…</Text>
  ```
- 不要写纯静态的内联样式（ESLint 的 `react-native/no-inline-styles` 会告警）。
- 间距优先用 flex `gap`（RN 0.71+ 支持），少用 margin 拼。
- 深入屏幕底部的滚动内容记得加安全区：`useSafeAreaInsets()` 后 `paddingBottom: insets.bottom + 24`。
- 可点击元素补 `accessibilityRole` / `accessibilityLabel` / `hitSlop`。
- 动效与切换：`LayoutAnimation`、`Animated` 均可，但不要为动画引入额外库。

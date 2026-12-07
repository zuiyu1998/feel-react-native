This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

## 技术栈

| 关注点 | 选型 |
| --- | --- |
| 路由 | React Navigation 7（native-stack + bottom-tabs + react-native-screens） |
| 服务端状态 | TanStack Query 5（缓存、重试、下拉刷新、AppState 回前台自动刷新） |
| 客户端状态 | Zustand 5 + persist（AsyncStorage 持久化） |
| 图标 | @react-native-vector-icons/ionicons 14（`/static` 入口，非 Expo 动态加载） |
| 主题 | 浅色 / 深色 / 跟随系统，同时提供给 React Navigation 的 theme |

## 目录结构

```
src/
  api/
    client.ts             # fetch 封装：baseURL、超时、ApiError
    posts.ts              # query key 工厂 + usePosts / usePost
    queryClient.ts        # 全局 QueryClient 默认配置
    useQueryAppFocus.ts   # AppState → TanStack Query focusManager
  components/             # Screen / AppButton / StateView / PostListItem / Icon
  navigation/
    types.ts              # RootStackParamList、TabParamList、全局类型增强
    RootNavigator.tsx     # NavigationContainer + Stack + 底部 Tab
  screens/                # Home（列表）/ Details（详情）/ Settings（设置）
  state/                  # Zustand stores：settings、favorites
  theme/                  # 色板、useAppTheme、Navigation 主题映射
```

## 新增页面

1. 在 `src/navigation/types.ts` 的 `RootStackParamList`（或 `TabParamList`）里声明参数类型。
2. 新建 `src/screens/XxxScreen.tsx`，用 `RootStackScreenProps<'Xxx'>` 拿到带类型的 `route` / `navigation`。
3. 在 `src/navigation/RootNavigator.tsx` 注册 `<Stack.Screen name="Xxx" ... />`，页面内调用
   `navigation.navigate('Xxx', { ... })`。

## 新增数据请求

```ts
export const todoKeys = {
  all: ['todos'] as const,
  list: () => [...todoKeys.all, 'list'] as const,
};

export function useTodos() {
  return useQuery({
    queryKey: todoKeys.list(),
    queryFn: () => apiRequest<Todo[]>('/todos'),
  });
}
```

## 新增全局状态

```ts
export const useCounterStore = create<CounterState>()(
  persist(
    set => ({
      count: 0,
      increment: () => set(state => ({ count: state.count + 1 })),
    }),
    { name: 'feel/counter', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
```

## 图标

图标统一走 `src/components/Icon.tsx`，名字有 `IoniconsIconName` 类型约束（写错直接 TS 报错）：

```tsx
import { Icon } from '../components/Icon';

<Icon name={focused ? 'newspaper' : 'newspaper-outline'} size={24} color="#2f6fed" />;
```

- 用的是 `@react-native-vector-icons/ionicons/static` 入口。v14 的默认入口是 **Expo 动态字体加载**，
  纯 RN 工程里会抛 `Dynamic font loading not supported`，所以这里固定用 `/static`。
- Android：`@react-native-vector-icons/ionicons` 自带的 gradle 任务（`copyFonts`）会在构建时把
  `Ionicons.ttf` 拷进 AAR 的 assets，无需手工复制字体。
- iOS：podspec 会把字体放进 bundle，但还需要在 `Info.plist` 的 `UIAppFonts` 里登记文件名
  （本项目已加 `Ionicons.ttf`），然后执行 `bundle exec pod install`。
- 再加一个图标集：`npm i @react-native-vector-icons/material-design-icons`，在 `Icon.tsx` 里
  补一个包装组件；Android 自动生效，iOS 记得把 `MaterialDesignIcons.ttf` 加进 `UIAppFonts`。
- 图标清单可以在 https://oblador.github.io/react-native-vector-icons/ 查，或看
  `node_modules/@react-native-vector-icons/ionicons/glyphmaps/Ionicons.json`。

## 校验

```sh
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm test            # jest（jest.setup.js 已 mock AsyncStorage）
```

`jest.config.js` 里的 `transformIgnorePatterns` 需要把以 ESM 发布的依赖（`@react-navigation`、`@tanstack`、`zustand`、`@react-native-async-storage`）加进白名单，否则 Jest 会报
`Cannot use import statement outside a module`。

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

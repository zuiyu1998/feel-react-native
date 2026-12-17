# 启动屏（Splash）

> **状态：已完成** ｜ 最后更新：2026-12-17
> 与当前代码一致，可作为实现依据。状态规则见 [../../README.md](../../README.md#状态)。

| 项       | 内容                                                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 实现     | `react-native-bootsplash@7.4.1`（原生启动屏）+ App 启动就绪后淡出隐藏                                                                                                     |
| 资源     | `assets/bootsplash_logo.png`（品牌图形）；生成到 Android `drawable-*/bootsplash_logo.png`、iOS `BootSplash.storyboard` / assets，以及 `assets/bootsplash/`（JS 动画清单） |
| 色彩     | 背景 `#F4F6F9`（与浅色主题 `background` 一致）；字标为白色 `feel` + 主色 `#2F6FED` 圆角方块                                                                               |
| 触发     | 冷启动显示原生启动屏；导航挂载完成且设置持久化恢复完成后隐藏（`fade: true`）                                                                                              |
| 关联需求 | [product-vision](../product-vision.md) §5、[open-questions](../open-questions.md) D-48                                                                                    |

## 1. 目标

- 使用社区成熟库 `react-native-bootsplash` 提供原生级启动屏（无白屏闪烁），冷启动即展示品牌；
- 启动屏在应用真正可交互后淡出：等待 `NavigationContainer.onReady` 与 Zustand 设置持久化恢复（`useSettingsStore.persist.hasHydrated()` / `onFinishHydration`），避免首帧闪烁或主题跳变；
- 资源可复现生成，Android / iOS 原生工程同步配置。

## 2. 启动流程

```
冷启动
  ↓
Android BootTheme（bootSplashBackground=#f4f6f9 + bootsplash_logo）
  ↓  RN 初始化（SafeAreaProvider / QueryClientProvider / RootNavigator 挂载）
  ↓  NavigationContainer.onReady  +  settingsStore 持久化恢复完成
BootSplash.hide({ fade: true })  → 淡出进入主界面
```

- 热启动/多任务恢复不重新展示启动屏；
- 设置恢复失败时 persist 也会结束 hydration 回调，随后正常隐藏（不设额外定时器，避免测试残留计时器）。

## 3. 原生配置

### Android

- `AndroidManifest.xml`：`MainActivity` 使用 `android:theme="@style/BootTheme"`；
- `res/values/styles.xml`：`BootTheme`（`parent="Theme.BootSplash"`）配置 `bootSplashBackground`、`bootSplashLogo`、`postBootSplashTheme=@style/AppTheme`；
- `MainActivity.kt`：

```kotlin
import com.swmansion.rnscreens.fragment.restoration.RNScreensFragmentFactory
import com.zoontek.rnbootsplash.RNBootSplash

override fun onCreate(savedInstanceState: Bundle?) {
  supportFragmentManager.fragmentFactory = RNScreensFragmentFactory()
  RNBootSplash.init(this, R.style.BootTheme)
  super.onCreate(savedInstanceState)
}
```

### iOS

- `ios/FeelReactNative/BootSplash.storyboard` + `Images.xcassets/BootSplashLogo-*` + `Colors.xcassets/BootSplashBackground-*`；
- `Info.plist` 的 `UILaunchStoryboardName` = `BootSplash`；
- 需在 macOS 上执行 `bundle exec pod install` 后重新构建。

### JS

- `App.tsx`：`BootSplash.hide({ fade: true })`，仅在导航 ready 且设置恢复完成后调用一次；
- `jest.setup.js` 已 mock `react-native-bootsplash`（`hide`、`isVisible`、`useHideAnimation`），避免 Jest 访问原生模块。

## 4. 资源重新生成

```sh
npx react-native-bootsplash generate assets/bootsplash_logo.png \
  --platforms=android,ios \
  --background="#F4F6F9" \
  --logo-width=112 \
  --assets-output=assets/bootsplash
```

> 修改资源/主题后需要重新构建原生包（`cd android; .\gradlew.bat assembleRelease` 或 `npm run android`），Metro reload 不够。

## 5. 验收标准

- 冷启动先看到 `#F4F6F9` 背景 + 居中品牌 logo，随后淡出进入 App（默认推荐页），无长时间白屏/卡在启动屏；
- 启动屏隐藏后设置主题与后端模式已按持久化值生效；
- `tsc` / `eslint` / `jest`（含 bootsplash mock）/ `docs:check` 通过；
- Android Release 构建成功并在模拟器/真机验证冷启动与淡出。

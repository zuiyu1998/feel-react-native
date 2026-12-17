# 原生环境与构建

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，可作为实现与评审依据；状态规则见 [README.md](../README.md#文档状态)。

> 这份文档说明跑起来需要什么环境、改过哪些原生文件、构建报错怎么查。

## 环境要求

| 依赖        | 要求                        | 说明                                                               |
| ----------- | --------------------------- | ------------------------------------------------------------------ |
| Node.js     | `>= 22.11.0`                | `package.json` 的 `engines` 字段约束                               |
| JDK         | 17                          | RN 0.88 + AGP 要求；Gradle 读 `JAVA_HOME`                          |
| Android SDK | API 37 / Build-Tools 37.0.0 | `android/build.gradle` 的 `compileSdkVersion`、`buildToolsVersion` |
| NDK         | 27.1.12297006               | 仅用到原生代码时必需                                               |
| Gradle      | 9.4.1                       | 由 `android/gradle/wrapper` 自动下载，无需手装                     |
| Kotlin      | 2.2.0                       | 同上，由 AGP 配置                                                  |
| iOS         | macOS + Xcode + CocoaPods   | Windows 无法构建 iOS                                               |

Android 关键配置（`android/build.gradle`）：`minSdk 24`、`compileSdk 37`、`targetSdk 36`。

### 本机现状（2026-12 记录，供排查参考）

- `JAVA_HOME` = `C:\Program Files\Microsoft\jdk-17.0.10.7-hotspot` ✅
- PATH 里的 `java` 仍是 `1.8.0_402` ⚠️ —— Gradle 走 `JAVA_HOME` 不受影响，但手工执行 `java`/`javac`
  相关命令时要注意，否则会看到 `Unsupported class file major version 61`。
- Android SDK 目前最高只有 `android-35` / `build-tools 35.0.0`，NDK 最高 `26.3.11579264`：
  首次 `npm run android` 时需要补装 API 37、Build-Tools 37.0.0、NDK 27.1.12297006。

补装（需要接受 license）：

```sh
sdkmanager "platforms;android-37" "build-tools;37.0.0" "ndk;27.1.12297006"
sdkmanager --licenses
```

## 常用命令

```sh
npm start                     # 启动 Metro
npm run android               # 构建并安装到已连接的设备/模拟器
cd android; .\gradlew.bat assembleDebug   # 只构建 APK（Windows）
cd android; .\gradlew.bat clean           # 清构建缓存
npx react-native doctor       # 环境体检（Node/JDK/SDK/设备）
```

iOS（macOS）：

```sh
bundle install
bundle exec pod install
npm run ios
```

## 本项目做过的原生改动

| 文件                                                                                                                      | 改动                                                                                                                                  | 为什么                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `android/app/src/main/java/com/feelreactnative/MainActivity.kt`                                                           | `onCreate` 设置 `RNScreensFragmentFactory`、调用 `RNBootSplash.init(this, R.style.BootTheme)` 后 `super.onCreate(savedInstanceState)` | react-native-screens ≥4.16 的 Fragment 恢复工厂要求 + react-native-bootsplash 启动屏初始化 |
| `ios/FeelReactNative/Info.plist`                                                                                          | 新增 `UIAppFonts = ['Ionicons.ttf']`；`UILaunchStoryboardName` 改为 `BootSplash`                                                      | iOS 字体登记；启动屏改用 BootSplash Storyboard                                             |
| `android/app/src/main/res/values/styles.xml`、`colors.xml`、`res/drawable-*/bootsplash_logo.png`、`AndroidManifest.xml`   | 新增 `BootTheme`（`Theme.BootSplash`）与品牌启动图，Activity 使用 `BootTheme`                                                         | react-native-bootsplash 原生启动屏（背景 #F4F6F9）                                         |
| `ios/FeelReactNative/BootSplash.storyboard`、`Images.xcassets/BootSplashLogo-*`、`Colors.xcassets/BootSplashBackground-*` | 启动屏 Storyboard 与资源                                                                                                              | iOS 原生启动屏                                                                             |

字体文件本身不需要手工拷贝：

- Android：`@react-native-vector-icons/ionicons` 的 gradle 任务 `copyFonts` 在构建时把 `Ionicons.ttf`
  放进 AAR 的 `assets/fonts`。
- iOS：podspec 的 `s.resources` 在 `pod install` 时把字体放进 bundle。

## 新增原生依赖后的流程

`react-native-screens`、`@react-native-async-storage/async-storage`、
`@react-native-vector-icons/ionicons` 都带原生代码，装完必须：

1. 重新构建原生包（`npm run android`），**Metro reload / Fast Refresh 不够**；
2. iOS 先 `bundle exec pod install` 再 build；
3. 若图标/字体不显示，`cd android; .\gradlew.bat clean` 后重装 App。

判断一个包是否有原生代码：看它的 `package.json` 里有没有 `android/`、`ios/`、`*.podspec`，
或直接 `npx react-native config` 看是否被自动链接。

## 常见报错

| 报错                                                              | 原因                                              | 处理                                                           |
| ----------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------- |
| `SDK location not found`                                          | 没有 `ANDROID_HOME` 或 `android/local.properties` | 设置 `ANDROID_HOME`，或写 `local.properties` 的 `sdk.dir`      |
| `Unsupported class file major version`                            | 用的是 JDK 8/11                                   | 让 `JAVA_HOME` 指向 JDK 17                                     |
| `Failed to install the app... INSTALL_FAILED_UPDATE_INCOMPATIBLE` | 设备上有同包名不同签名的旧 App                    | 先 `adb uninstall <package>`                                   |
| `Dynamic font loading not supported`                              | 用了图标包的默认入口（Expo 动态加载）             | 改成 `/static` 入口，见 [ui.md](ui.md)                         |
| 图标显示成方框 / 空白                                             | 字体没进包或没登记                                | Android 清构建重装；iOS 检查 `UIAppFonts` 并重新 `pod install` |
| `Cannot use import statement outside a module`（Jest）            | ESM 依赖没进 transform 白名单                     | 见 [testing.md](testing.md)                                    |
| Metro 卡在 `index.html` / 端口被占用                              | 旧 Metro 进程仍在                                 | `npx react-native start --reset-cache`，或杀掉占用 8081 的进程 |

## 包名与显示名

- `app.json`：`name`（注册组件名）与 `displayName`（桌面显示名），当前均为 `FeelReactNative`。
- Android 包名：`com.feelreactnative`（`android/app/src/main/java/com/feelreactnative`）。
- iOS Bundle Identifier：在 Xcode 的 Signing & Capabilities 里改。
- 改包名除了改目录，还要同步 `android/app/build.gradle` 的 `applicationId`、`namespace` 与
  `MainActivity.kt` 的 `package` 声明。

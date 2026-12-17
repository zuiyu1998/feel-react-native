# Feel

[![CI](https://github.com/zuiyu1998/feel-react-native/actions/workflows/ci.yml/badge.svg)](https://github.com/zuiyu1998/feel-react-native/actions/workflows/ci.yml)

基于 React Native 的垂直社区 App，初始化自 [React Native](https://reactnative.dev) 模板（[`@react-native-community/cli`](https://github.com/react-native-community/cli)）。

> **状态：已完成** ｜ 最后更新：2026-12-07
> 只有「已完成」状态的文档可以使用；状态规则见 [docs/README.md](docs/README.md#文档状态)。

## 技术栈

| 关注点     | 选型                                                                       |
| ---------- | -------------------------------------------------------------------------- |
| 路由       | React Navigation 7（native-stack + bottom-tabs + react-native-screens）    |
| 服务端状态 | TanStack Query 5（缓存、重试、下拉刷新、AppState 回前台自动刷新）          |
| 客户端状态 | Zustand 5 + persist（AsyncStorage 持久化）                                 |
| 图标       | @react-native-vector-icons/ionicons 14（`/static` 入口，非 Expo 动态加载） |
| 图片       | react-native-fast-image 10（原生内存/磁盘缓存，失败回退色块）              |
| 主题       | 浅色 / 深色 / 跟随系统，同时提供给 React Navigation 的 theme               |

## 目录结构

```
src/
  api/
    impressions.ts        # query key 工厂 + useCommunityMembers / usePersonDetail / useFeedback
    http.ts               # axios 客户端（可配置 baseURL、Bearer、超时、错误映射）
  remote.ts             # 真实后端接口实现（契约 v5.5.0）
  services.ts           # mock / http 门面
    queryClient.ts        # 全局 QueryClient 默认配置
    useQueryAppFocus.ts   # AppState → TanStack Query focusManager
  mock/                   # MVP 数据源：seed / db / services / 纯函数 engine
  components/             # Screen / AppButton / StateView / Icon / CoverImage（FastImage）
  navigation/
    types.ts              # RootStackParamList、TabParamList、全局类型增强
    RootNavigator.tsx     # NavigationContainer + Stack + 底部 Tab
  screens/                # Community / MyProfile / PersonDetail / ArticleDetail / BadgeDetail / DevPanel / Settings
  state/                  # Zustand stores：settings
  theme/                  # 色板、useAppTheme、Navigation 主题映射
docs/                     # 文档：design/（设计）+ engineering/（技术）+ contracts/（前后端契约）+ collaboration/ + ai/
scripts/                  # 工具脚本（docs:check 文档状态校验等）
```

## 文档

详细文档在 [`docs/`](docs/README.md)，分为**设计**、**技术**、**契约**、**协作**与 **AI 生成规范**；
**只有「已完成」的文档可以使用**（🚧 进行中 / ⛔ 已废除 仅供参考）：

| 文档                                                                               | 状态   | 内容                                                                                                         |
| ---------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------ |
| [docs/design/product-vision.md](docs/design/product-vision.md)                     | 已完成 | 产品愿景：垂直社区、文章数据达标后派发徽章（评论只做氛围）、运营设定的影响力，前 20 枚在详情页展示为第一印象 |
| [docs/design/user-system.md](docs/design/user-system.md)                           | 已完成 | 用户系统（App 地基）：账号 / 玩家 / 社区身份、认证会话、权限矩阵、生命周期与合规                             |
| [docs/design/badge-system.md](docs/design/badge-system.md)                         | 已完成 | 徽章系统：数据达标派发、多创建者、可扩展维度与条件、徽章包、审核状态机与规则引擎边界                         |
| [docs/design/article-system.md](docs/design/article-system.md)                     | 已完成 | 文章创作系统：草稿与发布、版本与系列、站内引用与统计数据、审核与 AI 标注                                     |
| [docs/design/open-questions.md](docs/design/open-questions.md)                     | 已完成 | 决策记录：27 条已定结论（P0/P1/P2）+ 5 条待验证假设 + 决策机制                                               |
| [docs/design/mvp-scope.md](docs/design/mvp-scope.md)                               | 已完成 | MVP 范围与实施评估：单社区 + 纯客户端 + mock 数据、不做私信/后端，含 mock 架构、里程碑与验收指标             |
| [docs/design/screens/community.md](docs/design/screens/community.md)               | 已完成 | 社区 Tab：无默认头，我的社区入口网格 + 发现新社区（搜索/加入）+ 排行榜 TOP3                                  |
| [docs/design/screens/communities.md](docs/design/screens/communities.md)           | 已完成 | 社区列表：搜索、加入、查看、创建入口                                                                         |
| [docs/design/screens/community-detail.md](docs/design/screens/community-detail.md) | 已完成 | 社区详情：复用社区首页主体                                                                                   |
| [docs/design/screens/create-community.md](docs/design/screens/create-community.md) | 已完成 | 创建社区：名称/简介/规则/头像色，创建者为 owner                                                              |
| [docs/design/screens/community-manage.md](docs/design/screens/community-manage.md) | 已完成 | 社区管理：资料、公告、置顶/精选、角色/移除/禁言/封禁/转让                                                    |
| [docs/design/screens/questions.md](docs/design/screens/questions.md)               | 已完成 | 问答列表：问题卡片（最新/热门），入口「提问」                                                                |
| [docs/design/screens/question-detail.md](docs/design/screens/question-detail.md)   | 已完成 | 问题详情：问题卡片 + 全部回答（下滑分页）+ 回答内互动与独立评论弹窗                                          |
| [docs/design/screens/ask-question.md](docs/design/screens/ask-question.md)         | 已完成 | 提问：标题 + 描述，发布为 question 作品                                                                      |
| [docs/design/screens/write-answer.md](docs/design/screens/write-answer.md)         | 已完成 | 写回答：正文填写，自动标题，发布为 answer 作品                                                               |
| [docs/design/screens/person-detail.md](docs/design/screens/person-detail.md)       | 已完成 | 用户详情：第一印象前 20 + 三档反馈 + 已连接状态                                                              |
| [docs/design/screens/settings.md](docs/design/screens/settings.md)                 | 已完成 | 设置：账号、主题、通知、重置演示数据                                                                         |
| [docs/design/screens/editor.md](docs/design/screens/editor.md)                     | 已废除 | 写文章：块级编辑、草稿、发布检查                                                                             |
| [docs/design/screens/article-detail.md](docs/design/screens/article-detail.md)     | 已完成 | 作品详情：真实封面 / 作者 / 正文 / 收藏·点赞·评论操作栏 / 楼中楼                                             |
| [docs/design/screens/badge-detail.md](docs/design/screens/badge-detail.md)         | 已完成 | 徽章详情：规则、达标快照、证据、影响力                                                                       |
| [docs/design/screens/my-profile.md](docs/design/screens/my-profile.md)             | 已完成 | 我的：B 站式个人中心（数据三格 / 徽章墙 / 快捷入口 / 游客登录）                                              |
| [docs/design/screens/recommended.md](docs/design/screens/recommended.md)           | 已完成 | 推荐：双列封面流（图文 / 视频），点作者进第一印象                                                            |
| [docs/design/screens/activity.md](docs/design/screens/activity.md)                 | 已完成 | 动态：作品封面/摘要/数据与徽章详情，支持类型筛选                                                             |
| [docs/design/screens/login.md](docs/design/screens/login.md)                       | 已完成 | 登录：手机号 + 密码（忘记密码 / 去注册入口），游客可浏览                                                     |
| [docs/design/screens/splash.md](docs/design/screens/splash.md)                     | 已完成 | 启动屏：react-native-bootsplash 原生启动屏 + 就绪后淡出隐藏                                                  |
| [docs/design/screens/register.md](docs/design/screens/register.md)                 | 已完成 | 注册：手机号 + 昵称 + 密码，自动登录，注销后可重注册                                                         |
| [docs/design/screens/reset-password.md](docs/design/screens/reset-password.md)     | 已完成 | 重置密码：手机号 + 验证码（演示 123456）+ 新密码                                                             |
| [docs/design/screens/change-password.md](docs/design/screens/change-password.md)   | 已完成 | 修改密码：校验当前密码，设置 8–64 位新密码                                                                   |
| [docs/design/screens/edit-profile.md](docs/design/screens/edit-profile.md)         | 已完成 | 编辑资料：昵称（30 天限改）+ 头像颜色                                                                        |
| [docs/design/screens/connections.md](docs/design/screens/connections.md)           | 已废除 | 已连接：双向成立结果页（MVP 无对话）                                                                         |
| [docs/design/screens/dev-panel.md](docs/design/screens/dev-panel.md)               | 已完成 | 开发面板：模拟阅读、推进一天、重置数据                                                                       |
| [docs/engineering/architecture.md](docs/engineering/architecture.md)               | 已完成 | 分层架构、目录职责、一次请求的完整链路                                                                       |
| [docs/engineering/navigation.md](docs/engineering/navigation.md)                   | 已完成 | 导航结构、新增页面/Tab、传参与类型、深链                                                                     |
| [docs/engineering/state-management.md](docs/engineering/state-management.md)       | 已完成 | Query 与 Zustand 的边界、缓存策略、乐观更新、持久化                                                          |
| [docs/engineering/ui.md](docs/engineering/ui.md)                                   | 已完成 | 主题系统、公共组件、图标（含 `/static` 入口的原因）                                                          |
| [docs/engineering/testing.md](docs/engineering/testing.md)                         | 已完成 | Jest 配置、AsyncStorage mock、测试写法与报错排查                                                             |
| [docs/engineering/native-setup.md](docs/engineering/native-setup.md)               | 已完成 | 环境要求、原生改动、构建命令、常见报错                                                                       |
| [docs/engineering/backend-integration.md](docs/engineering/backend-integration.md) | 已完成 | 真实后端接入：mock/http 切换、可配置地址、token 与错误映射、本地后端运行                                     |

| [docs/engineering/conventions.md](docs/engineering/conventions.md) | 已完成 | 命名、导入顺序、提交规范、Review 清单 |
| [docs/contracts/README.md](docs/contracts/README.md) | 已完成 | 契约子仓库：版本、兼容、变更流程 |
| [docs/contracts/openapi.yaml](docs/contracts/openapi.yaml) | 已完成 | 机器可读契约（前后端生成依据） |
| [docs/contracts/data-model.md](docs/contracts/data-model.md) | 已完成 | 共享实体与不变量 |
| [docs/contracts/endpoints.md](docs/contracts/endpoints.md) | 已完成 | 端点映射、错误码、关键语义 |
| [docs/contracts/business-rules.md](docs/contracts/business-rules.md) | 已完成 | 业务规则：UV、评论、徽章、动态、列表上限 |
| [docs/contracts/authorization.md](docs/contracts/authorization.md) | 已完成 | 权限矩阵与鉴权错误语义 |
| [docs/contracts/CHANGELOG.md](docs/contracts/CHANGELOG.md) | 已完成 | 契约版本与变更记录 |
| [docs/collaboration/README.md](docs/collaboration/README.md) | 已完成 | 角色、工作流、DoD |
| [docs/collaboration/ownership.md](docs/collaboration/ownership.md) | 已完成 | 模块边界与并行拆分 |
| [docs/ai/README.md](docs/ai/README.md) | 已完成 | 上下文、提示词、硬性规则 |
| [docs/ai/frontend.md](docs/ai/frontend.md) | 已完成 | 前端分层与页面模板 |
| [docs/ai/backend.md](docs/ai/backend.md) | 已完成 | 后端实现顺序与契约测试 |

## 连接真实后端

默认使用本地 Mock（离线）。设置 → 后端（数据来源）可切换「真实后端」并配置地址，支持保存、恢复默认与测试连接。演示账号密码统一 eel-demo-123456（Mock 13800138000；真实后端种子 13800000001–13800000004）。
默认地址集中在 [src/config.ts](src/config.ts)（`DEFAULT_API_BASE_URL = http://139.196.201.132:8080/api/v1`），运行时可在设置页覆盖并持久化。

真实后端：[zuiyu1998/feel](https://github.com/zuiyu1998/feel)（Rust，契约 v5.5.0）。本机运行：

```sh
# 后端仓库内（需 PostgreSQL；开发可用本机一次性库，见后端 README）
export DATABASE_URL=postgres://feel@127.0.0.1:55432/feel
export ENABLE_DEV_API=true RATE_LIMIT_PER_MINUTE=0
cargo run -- seed
cargo run            # 本地监听 127.0.0.1:8080；模拟器访问宿主机用 10.0.2.2:8080（需在设置页改地址）
```

详细说明见 [docs/engineering/backend-integration.md](docs/engineering/backend-integration.md)。

## 常用命令

```sh
npm start           # 启动 Metro
npm run android     # 构建并运行 Android
npm test            # Jest
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint（含 prettier 规则）
npm run docs:check  # 校验每份文档的状态声明与索引是否一致
```

> 新增了带原生代码的依赖（如 react-native-screens、async-storage、vector-icons、bootsplash）后必须重新构建原生包，
> 仅 Metro reload 不够。细节见 [docs/engineering/native-setup.md](docs/engineering/native-setup.md)。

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

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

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

# 架构

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，可作为实现与评审依据；状态规则见 [README.md](../README.md#文档状态)。

> 这份文档说明项目怎么分层、每个目录该放什么、一次数据请求会经过哪些环节。

## 技术栈

| 关注点 | 选型 | 版本 |
| --- | --- | --- |
| 框架 | React Native（新架构 / Hermes） | 0.88.1 |
| UI 运行时 | React | 19.3.0 |
| 路由 | React Navigation（native-stack + bottom-tabs） | 7.x |
| 原生依赖 | react-native-screens / react-native-safe-area-context | 4.31 / 5.11 |
| 服务端状态 | TanStack Query | 5.108 |
| 客户端状态 | Zustand（+ persist） | 5.1 |
| 持久化 | @react-native-async-storage/async-storage | 3.1 |
| 图标 | @react-native-vector-icons/ionicons（`/static`） | 14.0 |
| 语言 | TypeScript（strict） | 6.0 |

## 分层

```
┌──────────────────────────────────────────────┐
│ screens/       页面：拼装组件、处理导航与交互   │
├──────────────────────────────────────────────┤
│ components/    纯展示组件：只吃 props          │
├──────────────────────────────────────────────┤
│  hooks (api/)  数据 hook：usePosts / usePost   │
│  stores (state/) 本地状态：设置、收藏          │
├──────────────────────────────────────────────┤
│ api/client.ts  fetch 封装（超时/错误）         │
│ AsyncStorage   仅被 zustand persist 使用       │
└──────────────────────────────────────────────┘
```

依赖方向只能**从上往下**：

- `screens/` → `components/`、`api/`、`state/`、`theme/`
- `components/` → `theme/`，必要时 `api/` 的类型（如 `Post`）
- `api/`、`state/` → 互不依赖，也不 import 任何 React 组件
- `theme/` → `state/settingsStore`（只读主题偏好）

## 目录职责

| 路径 | 放什么 | 不放什么 |
| --- | --- | --- |
| `App.tsx` | Provider 装配（SafeArea / QueryClient / StatusBar） | 业务逻辑 |
| `src/api/` | HTTP 封装、query key 工厂、`useXxx` 查询 hook | JSX |
| `src/state/` | 全局客户端状态（Zustand store） | 网络请求 |
| `src/components/` | 可复用展示组件 | 导航调用、query 调用（`PostListItem` 只收回调） |
| `src/navigation/` | 参数类型、导航器装配、全局跳转类型增强 | 业务 UI |
| `src/screens/` | 页面级组合、数据订阅、事件 | 可复用的纯样式组件 |
| `src/theme/` | 色板、主题 hook、Navigation Theme 映射 | 具体业务色 |

## 一次列表请求的链路

```
HomeScreen
  └─ usePosts()                                  // src/api/posts.ts
       └─ useQuery({ queryKey: ['posts','list'], queryFn: fetchPosts })
            └─ fetchPosts()                       // 纯函数，可直接单测
                 └─ apiRequest<Post[]>('/posts')  // src/api/client.ts
                      └─ fetch(baseURL + path)    // 10s AbortController 超时

返回后：Query 缓存 → HomeScreen 订阅 → FlatList 渲染
下拉刷新：postsQuery.refetch()（isRefetching 控制 RefreshControl）
切后台再回来：AppState → focusManager → 过期数据自动重取
```

## 两套状态的边界

| 数据 | 归属 | 原因 |
| --- | --- | --- |
| 帖子列表 / 详情 | TanStack Query | 来自服务端，需要缓存、重试、失效、共享 |
| 主题模式、通知开关 | Zustand | 纯客户端偏好，需跨页面共享并持久化 |
| 收藏的帖子 id | Zustand | 本地行为，不依赖服务端；与列表数据解耦 |

同一个页面里两者可以组合：`HomeScreen` 用 `usePosts()` 拿列表、用 `useFavoritesStore()` 拿收藏集合，渲染时合并成 `isFavorite` 传给 `PostListItem`。

## 扩展指引

- 新增业务域（如 `todos`）：`src/api/todos.ts` +（按需）`src/state/todosStore.ts`，页面放在 `src/screens/`。
- 更换后端：只改 `src/api/client.ts` 的 `API_BASE_URL` 与各 `fetchXxx`，页面无感。
- 想加路径别名（`@/api/...`）：需要同时改 `tsconfig.json` 的 `paths`、`babel.config.js` 的 `module-resolver`，并确保 Metro 能解析；目前项目统一用相对路径。

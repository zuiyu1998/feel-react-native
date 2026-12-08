# 架构

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，可作为实现与评审依据；状态规则见 [README.md](../README.md#文档状态)。

> 这份文档说明项目怎么分层、每个目录该放什么、一次数据请求会经过哪些环节。

## 技术栈

| 关注点     | 选型                                                  | 版本        |
| ---------- | ----------------------------------------------------- | ----------- |
| 框架       | React Native（新架构 / Hermes）                       | 0.88.1      |
| UI 运行时  | React                                                 | 19.3.0      |
| 路由       | React Navigation（native-stack + bottom-tabs）        | 7.x         |
| 原生依赖   | react-native-screens / react-native-safe-area-context | 4.31 / 5.11 |
| 服务端状态 | TanStack Query                                        | 5.108       |
| 客户端状态 | Zustand（+ persist）                                  | 5.1         |
| 持久化     | @react-native-async-storage/async-storage             | 3.1         |
| 图标       | @react-native-vector-icons/ionicons（`/static`）      | 14.0        |
| 语言       | TypeScript（strict）                                  | 6.0         |

## 分层

```
┌──────────────────────────────────────────────┐
│ screens/       页面：拼装组件、处理导航与交互   │
├──────────────────────────────────────────────┤
│ components/    纯展示组件：只吃 props          │
├──────────────────────────────────────────────┤
│ hooks (api/)  数据 hook：useCommunityMembers / usePersonDetail / useFeedback │
│ stores (state/) 本地状态：设置；src/mock/ 负责数据源                      │
├──────────────────────────────────────────────┤
│ mock/services  与真实 API 同签名的 mock 服务   │
│ mock/db        内存 + AsyncStorage 持久化      │
└──────────────────────────────────────────────┘
```

依赖方向只能**从上往下**：

- `screens/` → `components/`、`api/`、`state/`、`theme/`
- `components/` → `theme/`，必要时借用 `mock/types` 的类型（如 `Badge`）
- `api/`（hooks）→ `mock/services`；接后端时只替换 services 实现
- `mock/` → `types`、`engine`（纯函数），不 import 任何 React 组件
- `theme/` → `state/settingsStore`（只读主题偏好）

## 目录职责

| 路径              | 放什么                                              | 不放什么                         |
| ----------------- | --------------------------------------------------- | -------------------------------- |
| `App.tsx`         | Provider 装配（SafeArea / QueryClient / StatusBar） | 业务逻辑                         |
| `src/api/`        | query key 工厂、`useXxx` 查询/变更 hook             | JSX、mock 实现细节               |
| `src/mock/`       | 种子数据、mock db、mock services、纯函数引擎        | React 组件                       |
| `src/state/`      | 全局客户端状态（Zustand store）                     | 网络请求                         |
| `src/components/` | 可复用展示组件                                      | 导航调用、query 调用（只收回调） |
| `src/navigation/` | 参数类型、导航器装配、全局跳转类型增强              | 业务 UI                          |
| `src/screens/`    | 页面级组合、数据订阅、事件                          | 可复用的纯样式组件               |
| `src/theme/`      | 色板、主题 hook、Navigation Theme 映射              | 具体业务色                       |

## 一次列表请求的链路（MVP 使用 mock）

```
CommunityScreen
  └─ useCommunityMembers()                                // src/api/impressions.ts
       └─ useQuery({ queryKey: ['impressions','members'], queryFn: fetchCommunityMembers })
            └─ fetchCommunityMembers()                    // src/mock/services.ts
                 └─ loadDb()                              // src/mock/db.ts（AsyncStorage 持久化）
                      └─ topBadges / evaluateRules        // src/mock/engine.ts（纯函数，可单测）

返回后：Query 缓存 → FlatList 渲染
进入详情：PersonDetail ← usePersonDetail(userId)
文章：ArticleDetail ← useArticle + useRecordArticleView（进页面计一次 UV）
徽章：BadgeDetail ← useBadgeDetail(grantId)
反馈：useFeedback() → sendFeedback() → isMutual() → 「已连接」
```

## 两套状态的边界

| 数据                  | 归属                    | 原因                                            |
| --------------------- | ----------------------- | ----------------------------------------------- |
| 今日印象 / 用户详情   | TanStack Query          | 需要缓存、失效与共享；MVP 由 mock services 提供 |
| 主题模式、通知开关    | Zustand                 | 纯客户端偏好，需跨页面共享并持久化              |
| 反馈、连接、mock 数据 | mock db（AsyncStorage） | 数据本身就是「服务端」，替换后端时整体迁移      |

同一个页面里两者可以组合：`PersonDetailScreen` 用 `usePersonDetail()` 拿印象、用 `useFeedback()` 提交三档反馈，成功后失效 feed 与详情缓存。

## 扩展指引

- 新增业务域（如 `todos`）：`src/api/todos.ts` +（按需）`src/state/todosStore.ts`，页面放在 `src/screens/`。
- 更换后端：只改 `src/api/client.ts` 的 `API_BASE_URL` 与各 `fetchXxx`，页面无感。
- 想加路径别名（`@/api/...`）：需要同时改 `tsconfig.json` 的 `paths`、`babel.config.js` 的 `module-resolver`，并确保 Metro 能解析；目前项目统一用相对路径。

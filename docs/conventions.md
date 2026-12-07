# 开发约定

> 这份文档约定代码风格、命名、导入顺序与提交流程，目的是让新增代码和现有代码看起来像一个人写的。

## 命名

| 类型 | 规则 | 示例 |
| --- | --- | --- |
| 组件文件 | `PascalCase.tsx`，与组件同名 | `PostListItem.tsx` |
| 页面 | `XxxScreen.tsx`，导出 `XxxScreen` | `SettingsScreen.tsx` |
| Hook | `useXxx.ts`，导出 `useXxx` | `useAppTheme.ts` |
| store | `xxxStore.ts`，导出 `useXxxStore` | `favoritesStore.ts` |
| API 模块 | 按业务域名，小写 | `posts.ts`、`client.ts` |
| 类型 | `PascalCase`，能描述含义 | `RootStackParamList`、`ThemeMode` |
| 常量 | `UPPER_SNAKE_CASE`（模块级） | `API_BASE_URL`、`TAB_ICONS`（历史命名） |

布尔变量用 `is/has/should` 前缀：`isPending`、`isFavorite`、`hasHydrated`。

## 导入顺序

按「外部 → 内部相对路径」分组，中间空一行；类型导入放同组末尾并用 `import type`：

```tsx
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { usePost } from '../api/posts';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/Icon';
import { useAppTheme } from '../theme/useAppTheme';
```

目前没有路径别名，统一用相对路径；新增别名需要同时改 `tsconfig.json` 与 `babel.config.js`。

## TypeScript

- 项目开启 `strict`，**不用 `any`**；确实需要时用 `unknown` + 收窄。
- 导出组件 props 的类型时优先就近定义（`type Props = {...}` 放在组件上方）。
- 路由参数、query key 用 `as const` 保持字面量类型。
- 不用 `enum`，用联合字面量：`type ThemeMode = 'system' | 'light' | 'dark'`。
- 服务端数据在 `src/api/*.ts` 里声明 `type`，页面直接 import 使用，不重复定义。

## 组件

- 函数组件 + `export function`；只有 `App.tsx` 用 `export default`（RN 入口约定）。
- 渲染函数、`tabBarIcon` 之类的 **props 常量定义在组件外**，避免每次渲染产生新组件
  （ESLint 规则 `react/no-unstable-nested-components`）。
- 展示组件不调用导航/请求，靠回调把行为交给页面。
- 列表 `renderItem` 里别做重计算；派生数据用 `useMemo` 或提前算好。

## 样式

- 静态样式进 `StyleSheet.create`，主题色用数组覆盖：
  ```tsx
  <Text style={[styles.title, { color: theme.colors.text }]}>…</Text>
  ```
- 不写纯静态内联样式（`react-native/no-inline-styles` 会告警）。
- 颜色只能来自 `theme.colors`，不要在组件里硬编码十六进制（新增颜色先加到 `theme.ts` 的深浅两套里）。
- 间距用 `gap`；底部可滚动内容加安全区 `insets.bottom`。

## 代码风格

- 由 Prettier 兜底：`singleQuote`、`trailingComma: all`、`arrowParens: avoid`。
- 保存前跑 `npm run lint`；`eslint .` 同时检查 prettier 规则，**零告警**再提交。
- 注释写「为什么」，不写「做了什么」；中文注释即可。

## 提交规范

采用 Conventional Commits，标题中文 + 前缀：

```
feat: 接入 React Navigation、TanStack Query、Zustand 与矢量图标
fix: 修复列表下拉刷新重复请求
docs: 补充状态管理文档
refactor: 抽出 StateView 统一空态
test: 补 favoritesStore 单测
chore: 升级 react-native-vector-icons
```

要求：

1. 一次提交只做一件事，提交信息能说清「改了什么、为什么」。
2. 提交前必须通过：`npm run typecheck`、`npm run lint`、`npm test`。
3. 涉及原生依赖的提交，在 body 里注明「需要重新构建」。
4. 不要把 `node_modules`、`.npm-cache`、构建产物提交上去（`.gitignore` 已覆盖）。

## 文档

- 新增/修改行为后，同步更新 `docs/` 下对应文档；新增文档在 [docs/README.md](README.md) 登记一行。
- 文档里的代码片段要能对着现有文件跑通，不要写「理想方案」与实际代码不一致的示例。

## Code Review 清单

- [ ] 新增状态是否放对了地方（服务端 → Query，客户端 → Zustand）？
- [ ] 新增路由参数是否可序列化、是否最小化？
- [ ] 颜色/间距是否复用主题和现有组件？
- [ ] 新增依赖是否有原生代码？需要重新构建的说明是否写进提交信息？
- [ ] 是否补了测试（至少 store 逻辑与冒烟渲染）？
- [ ] `typecheck` / `lint` / `test` 是否全绿？

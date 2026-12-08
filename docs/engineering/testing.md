# 测试

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，可作为实现与评审依据；状态规则见 [README.md](../README.md#文档状态)。

> 这份文档说明 Jest 怎么配置、为什么这么配置、怎么写新测试。

## 命令

```sh
npm test                 # 跑全部
npx jest __tests__/state.test.ts   # 跑单个文件
npm run lint             # ESLint（含 prettier 规则）
npm run typecheck        # tsc --noEmit
```

提交前至少跑一遍 `typecheck` + `lint` + `test`。

## 配置

[jest.config.js](../../jest.config.js)：

```js
module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-native-async-storage|@react-native-vector-icons|@react-navigation|@tanstack|zustand)/)',
  ],
};
```

三块配置各自解决的问题：

| 配置                      | 原因                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `preset`                  | 提供 RN 的 babel 转换、平台后缀解析（`.ios.js` / `.android.js`）与原生模块 mock                             |
| `setupFilesAfterEnv`      | 在每个测试文件执行前注入 AsyncStorage 的内存 mock                                                           |
| `transformIgnorePatterns` | 这些包以 **ESM** 发布，默认 Jest 不转译 `node_modules`，会报 `Cannot use import statement outside a module` |

⚠️ 覆盖 `transformIgnorePatterns` 时必须把 preset 默认白名单里的
`react-native` / `@react-native` / `@react-native-community` 一起写进去，否则 RN 自身的 ESM 源码会报同样的错。

## AsyncStorage 的内存 mock

[jest.setup.js](../../jest.setup.js) 用 `Map` 实现了 `getItem/setItem/removeItem/clear/getAllKeys/multi*`：

```js
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  const api = {
    getItem: jest.fn(async key => (store.has(key) ? store.get(key) : null)),
    // ...
  };
  return { __esModule: true, default: api, ...api };
});
```

为什么不用包自带的 `.../jest` mock：它的产物在 `lib/module`（ESM），需要额外把它加进 transform 白名单；
自己写 20 行更可控，也能顺手加 `jest.fn()` 用于断言调用。

## 现有测试

### store 单测（推荐主力）

[**tests**/state.test.ts](../../__tests__/state.test.ts) 直接操作 store，不渲染组件：

```ts
import { evaluateRules, topBadges } from '../src/mock/engine';

it('按影响力降序排列', () => {
  const badges = topBadges(grants, rules, 'u1');
  expect(badges.map(badge => badge.influence)).toEqual([80, 55, 35]);
});
```

`src/mock/engine.ts` 里的 `topBadges` / `evaluateRules` / `isMutual` 都是纯函数，
不需要渲染组件或访问 AsyncStorage，是现阶段最划算的测试对象。

### 渲染冒烟测试

[**tests**/App.test.tsx](../../__tests__/App.test.tsx) 用 `react-test-renderer` 渲染整个 `App`，
同时覆盖了 Provider 装配、导航器、图标组件的导入链路：

```tsx
await ReactTestRenderer.act(() => {
  ReactTestRenderer.create(<App />);
});
```

`act` 必须 `await`，否则会有 "not wrapped in act(...)" 告警。

## 写新的组件测试

项目目前只装了 `react-test-renderer`。如果需要 `render / fireEvent / screen` 这套 API，安装：

```sh
npm i -D @testing-library/react-native
```

涉及 `useQuery` 的组件要包 `QueryClientProvider`（每个用例用独立的 client，避免缓存串味）：

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}
```

需要覆盖网络时，把 `fetch` 换成桩：

```ts
global.fetch = jest.fn(async () => ({
  ok: true,
  status: 200,
  json: async () => [{ id: 1, userId: 1, title: 't', body: 'b' }],
})) as unknown as typeof fetch;
```

## 常见问题

| 现象                                           | 原因 / 处理                                                    |
| ---------------------------------------------- | -------------------------------------------------------------- |
| `Cannot use import statement outside a module` | 有新的 ESM 依赖没进 `transformIgnorePatterns` 白名单           |
| `act(...)` 告警                                | 渲染或状态更新没包在 `act` 里，或异步更新没 await              |
| 计时器/动画相关超时                            | `jest.useFakeTimers()` 并在用例结束时 `jest.useRealTimers()`   |
| 测试间状态互相影响                             | 忘记重置单例 store（`setState`）或复用了同一个 `QueryClient`   |
| `Invariant Violation: TurboModuleRegistry...`  | 某原生模块在 Jest 里没有 mock，先在 `jest.setup.js` 里 mock 掉 |

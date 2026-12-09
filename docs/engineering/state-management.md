# 状态管理

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，可作为实现与评审依据；状态规则见 [README.md](../README.md#文档状态)。

> 这份文档说明什么数据该放 TanStack Query、什么该放 Zustand，以及两套方案的常用写法。

## 先做判断

| 问题                                          | 放 Query       | 放 Zustand |
| --------------------------------------------- | -------------- | ---------- |
| 数据从服务端来？                              | ✅             | ❌         |
| 需要缓存、重试、去重、失效刷新？              | ✅             | ❌         |
| 多个页面共享同一份数据？                      | ✅             | ✅         |
| 需要写磁盘、重启后还在？                      | ❌（默认内存） | ✅         |
| 只是 UI 偏好 / 本地集合（收藏、草稿、开关）？ | ❌             | ✅         |
| 数据由用户操作产生、与服务器无关？            | ❌             | ✅         |

一句话：**服务端状态用 Query，客户端状态用 Zustand**。两者都不用的（只在一个页面里的临时值）就用 `useState`。

## TanStack Query

### 默认策略

[src/api/queryClient.ts](../../src/api/queryClient.ts)：

| 配置              | 值    | 含义                                 |
| ----------------- | ----- | ------------------------------------ |
| `staleTime`       | 60s   | 60s 内认为数据新鲜，切页面不重复请求 |
| `gcTime`          | 10min | 组件卸载后缓存保留 10 分钟           |
| `retry`           | 2     | 失败重试 2 次（移动网络抖动常见）    |
| mutations `retry` | 0     | 写操作不自动重试，避免重复提交       |

### query key 工厂

```ts
export const impressionKeys = {
  all: ['impressions'] as const,
  members: () => [...impressionKeys.all, 'members'] as const,
  person: (userId: string) =>
    [...impressionKeys.all, 'person', userId] as const,
};
```

好处：

- 失效整域：`invalidateQueries({ queryKey: impressionKeys.all })`
- 失效列表：`invalidateQueries({ queryKey: impressionKeys.members() })`
- 不会出现手写字符串导致 `['impressions']` 与 `['impression']` 对不上的问题

### 查询

```ts
export function useCommunityMembers() {
  return useQuery({
    queryKey: impressionKeys.members(),
    queryFn: fetchCommunityMembers,
  });
}
```

页面里用状态标志渲染，不要用 `data && ...` 猜：

```tsx
if (membersQuery.isPending) return <StateView loading title="加载中" />;
if (membersQuery.isError)
  return (
    <StateView
      title="加载失败"
      actionLabel="重试"
      onAction={() => membersQuery.refetch()}
    />
  );
const members = membersQuery.data ?? [];
```

### 写操作 + 乐观更新

以「标记 todo 完成」为例（字段与 key 按实际业务替换）：

```ts
export function useToggleTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (todo: Todo) =>
      apiRequest<Todo>(`/todos/${todo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: !todo.done }),
      }),
    // 1) 先改缓存，界面立刻响应
    onMutate: async todo => {
      await queryClient.cancelQueries({ queryKey: todoKeys.list() });
      const previous = queryClient.getQueryData<Todo[]>(todoKeys.list());
      queryClient.setQueryData<Todo[]>(todoKeys.list(), todos =>
        todos?.map(item =>
          item.id === todo.id ? { ...item, done: !item.done } : item,
        ),
      );
      return { previous };
    },
    // 2) 失败回滚
    onError: (_error, _todo, context) => {
      queryClient.setQueryData(todoKeys.list(), context?.previous);
    },
    // 3) 无论成败都以服务端为准
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.list() });
    },
  });
}
```

### 前后台刷新

React Native 没有浏览器 `window` 的 focus 事件，[src/api/useQueryAppFocus.ts](../../src/api/useQueryAppFocus.ts) 在
`App` 里把 `AppState` 映射到 `focusManager`：

```ts
AppState.addEventListener('change', status => {
  focusManager.setFocused(status === 'active');
});
```

这样 App 回到前台时，过期的数据会自动重取。离线感知（`onlineManager` + NetInfo）暂未接入。

## Tab 聚焦刷新

Tab 页面不会随切换卸载，后台失效的查询不会自动重取（真机联调时：改名后「我的」仍显示旧昵称）。
src/api/useRefetchOnFocus.ts 在页面重新获得焦点时统一 invalidateQueries()；社区页与「我的」页已接入。

## Zustand

### store 结构

[src/state/settingsStore.ts](../../src/state/settingsStore.ts) 是最小可抄模板（MVP 的领域数据在
`src/mock/db.ts` 里，不走 Zustand）：

```ts
export const useSettingsStore = create<SettingsState>()(
  persist(
    set => ({
      themeMode: 'system',
      notificationsEnabled: true,
      setThemeMode: themeMode => set({ themeMode }),
      setNotificationsEnabled: notificationsEnabled =>
        set({ notificationsEnabled }),
    }),
    {
      name: 'feel/settings', // AsyncStorage key
      version: 1, // 结构变更时配合 migrate
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        // 只存数据，不存函数
        themeMode: state.themeMode,
        notificationsEnabled: state.notificationsEnabled,
      }),
    },
  ),
);
```

要点：

- `create<T>()(...)` 的柯里化写法才能让 TS 正确推断 persist 中间件类型。
- `partialize` 显式列出落盘字段；函数本来就不会被序列化，但显式写能防止以后误加字段。
- `version` + `migrate` 用于结构升级：
  ```ts
  version: 2,
  migrate: (persisted, oldVersion) => {
    if (oldVersion < 2) {
      return { ...persisted, themeMode: 'system' };
    }
    return persisted;
  },
  ```

### 订阅

用选择器，只订阅需要的字段，避免整个 store 变化导致全页重渲染：

```ts
const themeMode = useSettingsStore(state => state.themeMode); // ✅
const setThemeMode = useSettingsStore(state => state.setThemeMode); // 函数引用稳定，不会额外渲染
const state = useSettingsStore(); // ❌ 任何字段变化都重渲染
```

派生值也可以放选择器里，例如「是否已连接」由 mock db 计算后放进 Query 结果，不必在组件里重复推导。

### 组件外访问

测试或非组件代码里用 `getState()`：

```ts
useSettingsStore.getState().setThemeMode('dark');
expect(useSettingsStore.getState().themeMode).toBe('dark');
```

### 持久化是异步的

`persist` 的 rehydrate 是异步的，首帧拿到的是初始值，之后才可能被磁盘数据覆盖。当前主题切换会有一次
「闪一下默认主题」的可能。要彻底消除，可以等水合完成再渲染导航：

```tsx
const hydrated = useSettingsStore.persist.hasHydrated();
if (!hydrated) return <Splash />; // 或用 useSettingsStore.persist.onFinishHydration 触发重渲染
```

目前项目为了简单没做这层，需求明确时再加。

## 测试

store 是纯逻辑，用 `getState()` 直接测，无需渲染组件（见 [testing.md](testing.md)）。
注意每个用例前 `setState` 重置，否则用例间会互相污染。

# 前端生成规范

> **状态：已完成** ｜ 最后更新：2026-12-12
> AI 生成前端代码时的约定与模板。状态规则见 [../README.md](../README.md#文档状态)。

## 1. 目录与分层

```
src/screens/      页面（一个文件一个页面）
src/components/   无业务组件（Screen / StateView / AppButton / CoverImage / Icon）
src/api/          TanStack Query hooks（唯一数据入口）
src/mock/         契约的参考实现（services / engine / seed / db / types）
src/navigation/   路由与参数类型
src/theme/  src/state/  主题与持久化设置
```

数据流固定为：`页面 → src/api hook → src/mock/services（未来 HTTP client）`。

## 2. 页面模板

```tsx
export function XScreen({ navigation }: TabScreenProps<'X'>) {
  const theme = useAppTheme();
  const query = useX();
  useRefetchOnFocus();

  if (query.isPending)
    return (
      <Screen>
        <StateView loading title="加载中…" />
      </Screen>
    );
  if (query.isError) {
    return (
      <Screen>
        <StateView
          actionLabel="重试"
          onAction={() => query.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  return <Screen>{/* 内容 */}</Screen>;
}
```

## 3. 必须遵守

| 规则     | 说明                                                               |
| -------- | ------------------------------------------------------------------ |
| 数据入口 | 只用 `src/api/*`；禁止 `import { fetchX } from '../mock/services'` |
| 查询键   | 在对应 hook 文件导出 `xxxKeys`，失效时用同一个 key                 |
| 登录边界 | 写操作走 `requireLogin`（Alert → Login），游客只读                 |
| 列表上限 | 按契约（推荐 20、动态 30）；不自行改排序                           |
| 组件复用 | `Screen`、`StateView`、`AppButton`、`CoverImage`、`Icon`           |
| 主题     | 颜色只能来自 `theme.colors`，不写死色值                            |
| 类型     | 共享类型从 `src/mock/types.ts`（未来 `src/types`）导入             |
| 错误     | 页面级错误用 `StateView` 重试；操作失败用 `Alert`                  |
| 测试     | 新逻辑补 Jest；纯函数优先放 `src/mock/engine.ts`                   |

## 4. 交互细节

- 评论/回复输入：悬浮编辑条（键盘上方，`bottom = max(keyboardHeight, insets.bottom)`）；
- 点赞/收藏：底部操作栏即时切换，失败回滚由 Query 失效完成；
- 删除一级评论：二次确认并提示级联删除回复；
- 游客点击写操作：`Alert` → `Login`，不静默失败。

## 5. 验收清单

- [ ] 页面结构符合 `docs/design/screens/<页面>.md`
- [ ] 加载 / 错误 / 空态齐全
- [ ] 游客与登录态行为正确
- [ ] 列表排序与上限与契约一致
- [ ] `tsc` / `eslint` / `jest` 通过
- [ ] 相关文档状态与索引更新

## 6. 参考实现

| 能力                 | 参考文件                              |
| -------------------- | ------------------------------------- |
| 双列封面流           | `src/screens/RecommendedScreen.tsx`   |
| 信息卡片列表         | `src/screens/ActivityScreen.tsx`      |
| 楼中楼 + 悬浮编辑条  | `src/screens/ArticleDetailScreen.tsx` |
| 个人中心 / 数据汇总  | `src/screens/MyProfileScreen.tsx`     |
| 封面图回退           | `src/components/CoverImage.tsx`       |
| Query 失效与聚焦刷新 | `src/api/useRefetchOnFocus.ts`        |

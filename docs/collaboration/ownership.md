# 模块所有权与边界

> **状态：已完成** ｜ 最后更新：2026-12-12
> 多人 + AI 并行时的文件归属，避免同时改同一文件。状态规则见 [../README.md](../README.md#文档状态)。

## 1. 所有权表

| 模块            | 归属        | 路径                                                 | 边界                                  |
| --------------- | ----------- | ---------------------------------------------------- | ------------------------------------- |
| 导航            | 前端 A      | `src/navigation/**`                                  | 只放路由与参数类型，不放业务          |
| 页面            | 前端 A/B    | `src/screens/**`                                     | 每页一个文件；组件在 `src/components` |
| 组件库          | 前端 A      | `src/components/**`                                  | 无业务依赖，只接收 props              |
| 主题 / 设置     | 前端 A      | `src/theme/**`、`src/state/**`                       | 持久化与主题                          |
| API hooks       | 前端 B      | `src/api/**`                                         | 只做 Query/Mutation 封装，不含 UI     |
| Mock 服务       | 契约负责人  | `src/mock/services.ts`                               | 与 `openapi.yaml` 一一对应            |
| Mock 数据       | 契约负责人  | `src/mock/seed.ts`、`types.ts`、`engine.ts`、`db.ts` | 种子、规则、聚合、持久化              |
| 测试            | 测试负责人  | `__tests__/**`                                       | 纯函数 + 服务层用例                   |
| 契约            | 契约负责人  | `docs/contracts/**`                                  | 唯一接口事实来源                      |
| 产品 / 页面设计 | 产品 / 设计 | `docs/design/**`                                     | 页面文档是验收依据                    |
| 协作 / AI 规范  | 契约负责人  | `docs/collaboration/**`、`docs/ai/**`                | 流程与生成规范                        |

> 「前端 A / B」代表两个人或两个 AI 会话，按模块分配，不按文件随意交叉。

## 2. 并行拆分建议

| 工作包                    | 依赖                      | 可并行                  |
| ------------------------- | ------------------------- | ----------------------- |
| 作品详情交互（评论/点赞） | 契约 + `WorkView`         | 与社区页独立            |
| 动态流信息（事件数据）    | 契约 + `ActivityEvent`    | 与详情页独立            |
| 推荐页封面/筛选           | 契约 + `CommunityArticle` | 独立                    |
| 我的页数据汇总            | 契约 + `MyProfile`        | 独立                    |
| 后端接口实现              | `openapi.yaml`            | 与前端并行（mock 先行） |
| 契约测试                  | mock + 后端               | 依赖两端骨架            |

## 3. 修改规则

1. 改动范围以「一个页面 / 一个 hook / 一个契约端点」为最小 PR。
2. 需要动 `src/mock/services.ts`：先更新 `openapi.yaml`，PR 中 @ 契约负责人。
3. 需要动 `src/mock/types.ts`：同时更新 `docs/contracts/data-model.md` 与契约 schema。
4. 共享组件（Screen / StateView / CoverImage）变更需通知所有页面 owner。
5. 禁止在 `src/screens` 里直接 `import ... from '../mock/services'`；必须走 `src/api/*`。

## 4. 冲突高发区

- `src/mock/services.ts`：所有接口都在这里 → 契约负责人统一合并；
- `src/navigation/types.ts`：新增路由会冲突 → 由导航 owner 统一改；
- `docs/README.md` 索引：多人同时追加 → 最后合并者统一排序；
- `package.json`：依赖变更单独 PR。

# 后端生成规范

> **状态：已完成** ｜ 最后更新：2026-12-12
> AI 按契约生成后端时的约定。状态规则见 [../README.md](../README.md#文档状态)。

## 1. 输入与输出

- 输入：`docs/contracts/openapi.yaml`、`docs/contracts/data-model.md`、`docs/design/**`（业务语义）。
- 输出：可运行的 HTTP 服务 + 数据库迁移 + 契约测试 + README（如何启动与联调）。

## 1.1 已有真实后端

真实后端仓库为 [zuiyu1998/feel](https://github.com/zuiyu1998/feel)（Rust + PostgreSQL），已实现契约 v4.6 全部路径；App 通过 `src/api/remote.ts` 接入，可在设置页配置地址。前端联调说明见 [backend-integration](../engineering/backend-integration.md)。

## 2. 推荐技术形态（v1.1）

| 层       | 选择                           | 说明                                        |
| -------- | ------------------------------ | ------------------------------------------- |
| 运行时   | Node 22 + Fastify（或 NestJS） | 与前端 TS 共享类型                          |
| 数据库   | PostgreSQL                     | 关系清晰：works / stats / comments / grants |
| 迁移     | Prisma 或 node-pg-migrate      | 每次 schema 变更一个迁移                    |
| 定时任务 | node-cron / 队列               | T+1 聚合与派发                              |
| 测试     | Vitest                         | 契约测试：同一请求对比 mock                 |
| 部署     | Docker Compose（单机即可）     | 内测阶段够用                                |

## 3. 实现顺序

1. 生成实体与迁移（对齐 `data-model.md`）；
2. 实现读接口（社区、作品、评论、动态、徽章、我的）；
3. 实现写接口（views / save / like / comments / reactions / profile）；
4. 实现认证（手机号 + 验证码；内测固定码或短信服务）；
5. 实现 T+1 派发任务（`dispatchGrants` 语义与 mock 一致）；
6. 契约测试：对每个端点用 mock 种子数据对比响应；
7. 生成联调说明（环境变量、种子、账号）。

## 4. 必须遵守

| 规则      | 说明                                                           |
| --------- | -------------------------------------------------------------- |
| 契约优先  | 字段、错误码、列表上限与 `openapi.yaml` 一致；新增字段必须可选 |
| UV 去重   | `(workId, userId, date)` 唯一；重复进入不增加                  |
| 点赞/收藏 | `PUT` 幂等切换；返回最新状态；未登录 401                       |
| 评论      | 两级；删除一级级联；只能删自己的（403）                        |
| 徽章      | 只由已发布作品的统计产生；T+1 聚合；快照不可变；不可隐藏       |
| 第一印象  | 影响力降序前 20；不提供隐藏/排序接口                           |
| 隐私      | 不返回他人收藏/点赞明细；游客只读                              |
| 观测      | 结构化日志：requestId、userId、path、status、latency           |

## 5. 契约测试

```ts
// 伪代码：同一请求分别打 mock 与后端，逐字段对比
const mock = await fetchRecommendedArticles();
const real = await http.get('/community/works/recommended');
expect(real).toEqual(expectContractShape(mock));
```

- 覆盖：列表顺序、上限、字段类型、空数组、未登录 401、404、校验错误。
- CI 中运行；契约变更时先失败，提醒两端同步。

## 6. 迁移与兼容

- 破坏性字段变更：新增列 + 回填 + 双写期 → 切换读 → 删旧列（分三步）；
- 评论树：`parent_id` 自引用 + `reply_to_user_id`；
- 统计表按天聚合用物化视图或定时任务（T+1）。

## 7. 验收清单

- [ ] `openapi.yaml` 所有端点可用（含错误码）
- [ ] 契约测试与 mock 一致
- [ ] 种子数据可复现（与 `src/mock/seed.ts` 对齐）
- [ ] T+1 任务幂等（重复执行不重复派发）
- [ ] Docker 一键启动，README 有联调步骤
- [ ] 文档：后端 README 与契约变更记录已更新

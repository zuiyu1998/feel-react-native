# Contracts（前后端共享契约子仓库）

> **状态：已完成** ｜ 最后更新：2026-12-12
> 前后端、AI 生成与多人协作共用的**唯一接口事实来源**。状态规则见 [../README.md](../README.md#文档状态)。

## 1. 这是什么

`docs/contracts` 是前后端共享的契约子仓库（当前以目录形式放在主仓库；后端仓库出现后可转为 git submodule / 独立包）：

- `openapi.yaml`：机器可读的接口契约（23 个端点、17 个 schema）；
- `data-model.md`：共享实体、语义与不变量；
- `endpoints.md`：端点 ↔ mock ↔ hook ↔ 页面映射、错误码、关键语义；
- `CHANGELOG.md`：契约版本与变更记录。

前端（mock / hooks / 页面）、后端（接口 / 定时任务 / 迁移）与 AI 生成都只依赖这里，不各自维护接口说明。

## 2. 使用方式

| 角色 | 用法                                                                                |
| ---- | ----------------------------------------------------------------------------------- |
| 前端 | 按 `openapi.yaml` 写 `src/mock/services.ts` 与 `src/api/*` hooks；字段与错误码对齐  |
| 后端 | 按 `openapi.yaml` 生成路由与模型；用契约测试对比 mock 响应                          |
| AI   | 先读本目录三个文件，再读页面设计与工程约定（见 [../ai/README.md](../ai/README.md)） |
| 评审 | 契约变更 PR 必须包含 `CHANGELOG.md` 条目与 mock 同步                                |

## 3. 版本与兼容

1. 版本号 `v1.x`：新增可选字段 / 端点 = minor；删除或改变语义 = major（`v2`）。
2. 冻结窗口：契约合并后 24 小时内不改字段，只允许新增可选字段。
3. 破坏性变更：新增端点或 v2 前缀，提供迁移说明；不得静默改字段。
4. 旧前端兼容：后端至少保留一个 minor 版本的双读/双写期。
5. 每次变更在 `CHANGELOG.md` 记录「版本 / 日期 / 变更 / 影响」。

## 4. 变更流程

```
改 openapi.yaml + data-model / endpoints
   ↓
同一 PR 更新 src/mock/services.ts（含类型）
   ↓
前端 hooks/页面、后端实现分别生成
   ↓
契约测试（同一请求对比 mock 与后端）
   ↓
更新 CHANGELOG 与文档状态
```

- 只改契约不改 mock：视为未完成；
- 只改 mock 不改契约：视为违规；
- 前端不得直接依赖 mock 实现（必须经 `src/api/*`）。

## 5. 转为独立仓库 / submodule

后端仓库建立后：

```sh
# 方案 A：独立仓库 + submodule
git submodule add <contracts-repo-url> docs/contracts
# 方案 B：发布为 npm 包（@feel/contracts），前后端共享类型
```

转为 submodule 后，`docs:check` 不再遍历子仓库内部文件；届时在本页登记其版本与提交号。

## 6. 目录

```
docs/contracts/
├── README.md         本文件：定位、版本、流程
├── openapi.yaml      OpenAPI 3.1 契约
├── data-model.md     实体与不变量
├── endpoints.md      端点映射、错误码、关键语义
└── CHANGELOG.md      版本记录
```

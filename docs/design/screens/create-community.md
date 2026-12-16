# 创建社区（CreateCommunityScreen）

> **状态：已完成** ｜ 最后更新：2026-12-16
> 与当前代码一致，可作为实现依据。状态规则见 [../../README.md](../../README.md#状态)。

| 项       | 内容                                                          |
| -------- | ------------------------------------------------------------- |
| 路由     | Stack `CreateCommunity`（无参数）                             |
| 入口     | 社区列表「创建社区」                                          |
| 出口     | 创建成功 `replace` 到 `CommunityDetail`                       |
| 数据     | `useSession()`、`useCreateCommunity()`（`POST /communities`） |
| 关联需求 | [open-questions](../open-questions.md) D-41                   |

## 1. 页面结构

```
┌──────────────────────────────┐
│ 创建社区                        │
│ 名称（2–20 字） [           ]    │
│ 简介（≤200 字） [           ]    │
│ 规则（≤1000 字）[           ]    │
│ 头像颜色 [8 色圆点]              │
│ [ 创建社区 ]                    │
└──────────────────────────────┘
```

## 2. 交互与状态

- 未登录：`StateView`「还没有登录」→ 去登录；
- 客户端校验：名称 2–20 字、简介 ≤200、规则 ≤1000；
- 创建成功：创建者为 owner 并自动加入，跳转该社区详情；每用户最多创建 5 个社区（超限提示）；
- 名称重复等服务端错误通过 `Alert` 展示。

## 3. 契约

- `POST /communities { name, description?, avatarColor?, rules? }` → `Community`；
- `avatarColor` 使用 8 色枚举（与资料编辑一致）。

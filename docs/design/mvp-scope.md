# MVP 范围与实施评估

> **状态：已完成** ｜ 最后更新：2026-12-07
> 范围已确认（D-28 ~ D-31），可作为实现依据。状态规则见 [README.md](../README.md#文档状态)。

| 项 | 内容 |
| --- | --- |
| 状态 | 已完成 · v2（范围已确认） |
| 最后更新 | 2026-12-07 |
| 结论 | **MVP = 单社区 + 纯客户端 + mock 数据**：不做后端、不做私信，先跑通「文章 → 数据 → 徽章 → 前 20 → 双向连接」 |
| 关联 | [product-vision](product-vision.md)、[user-system](user-system.md)、[article-system](article-system.md)、[badge-system](badge-system.md)、[decision-log](open-questions.md) |

## 1. 确认后的形态

| 决策 | 结论 | 影响 |
| --- | --- | --- |
| 社区 | **单社区**（跑步），邀请制内测 | 分发池、种子用户、冷启动都只服务一个圈层 |
| 私信 | **不进 MVP** | 双向成立后只展示「已连接」，对话留给 v1.1 |
| 后端 | **不实现，采用 mock 数据** | 纯客户端交付；接口按未来契约设计，后续替换实现即可 |
| 首月门槛 | 「第一篇文章被 **5 人**读过」 | 100 人社区里 10 人读过于苛刻，5 人可达 |

## 2. 技术形态：mock 优先，接口不变

```
UI（screens）
   │  TanStack Query（现有约定）
   ▼
mock services（src/mock/services/*）      ← 与未来真实 API 同签名
   │
   ▼
mock db（内存 + AsyncStorage 持久化）    ← 重启后数据还在
   │
   ▼
seed 数据（src/mock/seed.ts）
```

关键约束：

- **接口先行**：`api/` 里的函数签名（`fetchImpressions`、`fetchPersonDetail`、`postFeedback`…）不变，
  mock 只是替换实现；接后端时改一层适配即可，页面与 Query 层不动。
- **数据可复现**：种子数据固定（12 个用户、1 个社区、约 20 篇文章、稳定的影响力配置），
  任何人拉代码打开都能看到同一份演示数据。
- **时间可推进**：开发面板提供「模拟 N 次阅读」「推进 1 天」，用于演示 T+1 聚合与徽章派发。
- **规则硬编码**：3 条规则写在 mock 里（不实现 DSL），与未来规则引擎的行为对齐。

### mock 数据模型（客户端）

```ts
type MockUser = { id: string; nickname: string; avatarSeed: string; communityId: string };
type MockArticle = { id: string; authorId: string; title: string; body: string; publishedAt: string };
type MockStats = { articleId: string; views: number; uniqueViews: number; savedBy: number };
type MockBadgeRule = {
  id: string;
  dimension: 'views' | 'saves';
  threshold: number;
  influence: number;               // 运营设定值，先写死
};
type MockGrant = { userId: string; ruleId: string; articleId: string; awardedAt: string; snapshot: MockStats };
type MockReaction = { onUserId: string; fromUserId: string; kind: 'feel' | 'want' | 'pass' };
type MockConnection = { userIds: [string, string]; createdAt: string };
```

## 3. 三条 mock 徽章规则

| 规则 | 维度 | 阈值 | 影响力 | 说明 |
| --- | --- | --- | --- | --- |
| 第一篇文章被读过 | UV | ≥ 5 | 35 | 新人保底，7 天内可达 |
| 单篇被收藏 | savedBy | ≥ 5 | 55 | 中档 |
| 单篇被阅读 | UV | ≥ 100 | 80 | 里程碑 |

派发时机：每次「推进 1 天」时按 T+1 聚合结果扫描一次，达标的立即授予并写入 `MockGrant`。

## 4. 页面范围

| 页面 | 内容 | 是否 MVP |
| --- | --- | --- |
| ImpressionFeed | 今日 9 张「人」的卡片（前 3 枚徽章 + 总数） | ✅ |
| PersonDetail | 第一印象前 20（3 列网格）+ 三档反馈 + 辅助信息 | ✅ |
| ArticleDetail | 正文 + 阅读计数（进入即计一次 UV）+ 收藏 | ✅ |
| BadgeDetail | 规则说明 + 证据文章 + 达标快照 | ✅ |
| Editor | 标题 + 文本 + 发布（本地草稿） | ✅ |
| Connections | 已连接列表（无对话入口） | ✅ |
| MyProfile | 徽章墙 + 前 20 自我预览 | ✅ |
| DevPanel | 模拟阅读 / 推进 1 天 / 重置数据 | ✅（仅开发） |
| 私信 / 对话 | — | ❌ |
| 社区列表 / 多社区 | — | ❌ |
| 运营后台 | — | ❌ |
| 举报 / 审核 | — | ❌（内部演示不涉及公开内容） |

导航沿用现有 Stack + Tab：Tab 为「印象 / 我的」，Stack 增加 `PersonDetail`、`ArticleDetail`、`BadgeDetail`、`Editor`、`Connections`、`DevPanel`。

## 5. 核心闭环（演示脚本）

```
1. 启动（mock 登录，默认进入「跑步」社区）
2. 写一篇文章并发布
3. 打开 DevPanel → 模拟 6 次阅读 → 推进 1 天
4. 回到「我的」→ 徽章墙出现「第一篇文章被读过」
5. 在印象列表点开某个人 → 详情页前 20 → 点「有感觉」
6. DevPanel 把对方也设为「有感觉」→ 刷新 → 「已连接」出现
```

闭环判据：**新用户 7 天内拿到首枚徽章，并完成一次双向连接。**

## 6. 里程碑（纯客户端，约 2 周）

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| M1-A（3–4 天） | mock db + seed + 接口层；ImpressionFeed、PersonDetail、反馈 | 今日 9 张可滚动、详情前 20 排序正确、反馈落库 |
| M1-B（3–4 天） | Editor、ArticleDetail、统计模拟、T+1 派发、BadgeDetail | DevPanel 推进后能看到徽章派发与证据快照 |
| M1-C（2–3 天） | MyProfile、Connections、DevPanel 完善、空态与错误态 | 演示脚本 6 步一次跑通 |

## 7. 验收指标（演示口径）

| 指标 | 目标 |
| --- | --- |
| 演示脚本 | 6 步全通，无需手工改数据 |
| 数据一致性 | 同一用户两次进入详情页，前 20 排序完全一致 |
| 性能 | 首屏渲染 < 300ms（mock 数据 20 篇文章量级） |
| 崩溃 | 冷启动、切后台再回来、无网络均不崩 |

## 8. 风险

| 风险 | 缓解 |
| --- | --- |
| mock 与真实 API 行为漂移 | 接口签名先行；mock 里保留 `delay`、错误分支，模拟延迟与失败 |
| 客户端算「统计聚合」与真实后端不一致 | 聚合逻辑独立成纯函数（可单测），未来后端复用同一套口径文档 |
| «已连接» 没有对话，体验断了 | 连接成功页明确提示「对话将在下个版本开放」，并提供「记住这个人」的收藏 |
| 种子数据太少，前 20 展示不满 | seed 里给每个用户 3–8 枚徽章，保证列表有内容 |

## 9. 后续（v1.1+）

1. 接真实后端：替换 `src/mock/services`，`api/` 与页面不动。
2. 私信/对话系统：独立设计（消息模型、实时通道、举报）。
3. 多社区、徽章包、多创建者审核、运营后台、合规（隐私政策/删除/未成年人）。

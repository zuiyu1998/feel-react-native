# 徽章系统设计文档

> **状态：已完成** ｜ 最后更新：2026-12-07
> 已定稿，决策见 [open-questions.md](open-questions.md)；可作为实现与评审依据。状态规则见 [README.md](../README.md#文档状态)。

| 项 | 内容 |
| --- | --- |
| 状态 | 已完成 · v2 定稿 |
| 最后更新 | 2026-12-07 |
| 读者 | 产品、服务端、客户端工程、运营、社区管理员 |
| 上游文档 | [product-vision.md](product-vision.md)（徽章由文章数据达标派发） |
| 关联文档 | [article-system.md](article-system.md)（数据来源）、[user-system.md](user-system.md)（创建者身份与权限） |

> 徽章不是一张固定的表，而是一套**可扩展的数据驱动规则体系**：文章发布后积累阅读、收藏、引用数据，
> 数据达到阈值时由系统自动派发徽章；徽章定义由多个创建者共同维护，新维度、新规则、新徽章包可以通过配置扩展，
> 不需要改代码、不需要发版。

## 1. 设计目标

| 目标 | 说明 |
| --- | --- |
| 数据驱动 | 徽章的唯一触发是文章数据达标，**发布文章本身不产徽章** |
| 多创建者 | 一枚徽章由社区、领域专家、运营共同定义（发起者 + 共同创建者 + 审核者） |
| 可扩展 | 新增「维度 / 条件 / 徽章包」是配置行为，不改客户端、不重新发版 |
| 可治理 | 创建要审核，影响力由运营审定，规则变更留版本与日志 |
| 可追溯 | 每枚已授予徽章绑定「规则 + 版本 + 文章证据 + 达标快照」 |

## 2. 核心对象

```
BadgePack（徽章包，可安装到社区）
  └── BadgeRule（徽章规则 / 定义）         ← 多创建者维护、版本化
        ├── Dimension（维度，可注册扩展）
        ├── Condition（声明式条件，读取文章统计）
        ├── Creators[]（发起者 / 共同创建者 / 审核者）
        └── Influence（运营设定，唯一事实源）

BadgeGrant（授予记录）
  └── 绑定 ruleVersion + 文章证据 + 达标时的数据快照
```

| 对象 | 职责 | 关键字段 |
| --- | --- | --- |
| **BadgeRule** | 徽章定义：叫什么、按什么数据阈值授予、谁创建 | `dimensionId`、`condition`、`creators[]`、`version`、`status` |
| **Dimension** | 可扩展的评估维度（浏览 / 收藏 / 引用 / 质量 / 系列 / 自定义） | `id`、`evaluator`、`inputSchema` |
| **BadgePack** | 一组徽章的集合，可被社区安装与升级 | `id`、`version`、`rules[]`、`maintainers[]` |
| **BadgeGrant** | 授予记录，绑定规则版本、文章与达标快照 | `userId`、`ruleId`、`ruleVersion`、`evidence`、`snapshot` |

## 3. 触发模型：数据达标，而不是发布动作

```
文章发布 ──▶ 只写入文章与初始统计（不触发任何规则）
                │
                ▼
       统计聚合（每 10 分钟）
         · views / uniqueViews（阅读、去重阅读）
         · savedBy（收藏）
         · quotedBy（站内引用，自引用不计）
         · seriesCompleted（系列完结 + 数据）
                │
                ▼
       规则扫描：condition 求值
                │  达标
                ▼
       防刷校验（异常流量剔除、账号去重、频率）
                │
                ▼
       派发 Badge（含文章证据与达标快照）──▶ 印象重排
```

要点：

- **发布不产徽章**：写文章只是把内容放进统计池；写得多但没人读，不会得到徽章。
- **阈值判定基于聚合后的可信数据（D-01/D-02）**：UV 为准、阅读时长 ≥ 10 秒才计入、曝光不计；
  实时值只用于展示，**达标判定用 T+1 稳定值**，扫描每 10 分钟一次。
- **剔除可申诉（D-03）**：异常流量自动剔除；作者 7 天内可申诉，由运营人工补算。
- **延迟可接受**：派发通常有小时级延迟（扫描周期 + T+1 聚合），不承诺实时。
- **不追溯历史**：规则发布后从「当前数据」开始判定；运营可显式执行一次「补发」，需要审计。

## 4. 多创建者模型

```ts
type BadgeCreatorRole = 'owner' | 'co-author' | 'reviewer';

type BadgeCreator = {
  userId: string;
  role: BadgeCreatorRole;
  addedAt: string;
};
```

规则：

- **至少一个 owner**；`co-author` 可多人（这就是「多个创建者」）；`reviewer` 由运营或社区管理员指派。
- **职责分离**：reviewer 不能同时是该规则的 owner / co-author（避免自己审自己）。
- **权限来源**：`owner` / `co-author` 需要具备 `moderator` 或以上角色，或通过运营认证的领域专家
  （见 [user-system.md](user-system.md) §6 权限矩阵）。
- **共同署名**：徽章详情页展示创建者（头像 + 昵称 + 角色），可追溯「这枚徽章是谁定义的」。
- **责任绑定（D-19）**：规则出事时 **owner 主责、co-author 记过**；创建者可据此申诉，
  信誉分在 M3 实现后用于限制创建权限。
- **影响力**：创建者可提交**建议影响力**与理由，最终值仍由运营审定（见 §6）。

## 5. 扩展性设计

### 5.1 维度（Dimension）可注册

核心维度：`views`（阅读）、`saves`（收藏）、`citations`（引用）、`quality`（评审）、`series`（系列）。
新增维度只需注册一个评估器，**输入必须是文章维度的统计数据**，不改客户端：

```ts
type Dimension = {
  id: string;                       // 例如 'completion-rate'
  name: string;
  input: 'articleStats' | 'citations' | 'series';
  evaluate: (input: DimensionInput) => number;
  window?: '7d' | '30d' | '90d' | 'all';
};
```

示例：`completion-rate`（完读率）、`citation-depth`（被引用的下游深度）、`reader-quality`（收藏者中
资深创作者占比）。维度只负责算数，不负责判定通过与否，判定交给规则条件。

### 5.2 条件（Condition）声明式

条件是可解释的表达式，只能读取已注册维度，禁止内嵌脚本：

```
condition = "views(article) >= 100000 AND uniqueViews >= 30000"
          | "savedBy >= 500"
          | "quotedBy >= 100 AND citationDepth >= 2"
          | "seriesCompleted >= 1 AND seriesViews >= 50000"
```

支持：

- 比较（`>=`、`<=`、`==`）与逻辑（`AND`、`OR`、`NOT`）；
- 时间窗（`7d` / `30d` / `90d` / `all`）；
- 聚合（`sum`、`max`、`distinct`）；
- 去重与排除（自引用不计、异常流量剔除后的值）。

约束：表达式必须可静态校验（语法 + 维度存在 + 字段合法），**只允许声明式、禁止任意代码执行**
（D-20，安全边界见 §12）。

### 5.3 徽章包（BadgePack）

- 把一组相关规则打成包（如「跑步赛季包」= 阅读 1 万、被引用 10 次、系列完结），带 semver 版本。
- 社区可**安装 / 升级 / 卸载**徽章包；安装即生效（规则状态变为 published）。
- 升级采用「新增规则 + 标记旧规则 deprecated」，不修改已授予记录。
- 包可以有多个维护者（maintainers），与规则的 creators 分离：包管发布，规则管条件。
- **上限与冲突（D-21）**：单个社区最多安装 **10 个包**；包与包之间规则冲突由运营裁决。

## 6. 创建与审核流程

```
draft ──提交──▶ submitted ──审核──▶ published
  ▲                 │                  │
  └────打回─────────┘                  ▼
   （rejected）                     deprecated（被新版本替代）
```

- **谁能创建（D-08/D-22）**：社区 owner / moderator、认证领域专家；平台运营可直接创建官方徽章。
  普通玩家不能直接创建，只能**提案**（发在社区里，由管理员采纳为 draft）；第三方 / 机构徽章暂不开放。
- **审核项**：条件可计算、数据可得、与已有规则不冲突（同维度阈值重叠）、反刷风险、
  预计达标人数是否符合预期、影响力建议是否合理。
- **发布**：规则进入 `published`，之后的达标才派发；**不追溯**发布前的数据
  （除非运营显式执行「补发」，需记审计）。
- **下线**：`deprecated` 只停止新派发，已授予的徽章保留并按当前影响力参与印象排序。

## 7. 影响力与多创建者的关系

- 影响力是**规则级**属性（见 [product-vision.md](product-vision.md) §5.3），同一规则的所有授予共享。
- **尺度（D-17）**：全局统一值；M3 再评估按社区分尺度。
- 创建者（owner / co-author）可在提交时附带**建议值**与理由；运营可以采纳、调整或拒绝。
- 最终值只能由运营设定，**双人复核**后发布，写入 `InfluenceChangeLog`（含 ruleId 与版本）。
- 规则升版本时，影响力默认沿用上一版本；运营可单独调整。

## 8. 反滥用（徽章规则侧）

| 风险 | 对策 |
| --- | --- |
| 刷阅读 | UV 去重、异常流量识别（无停留、无滚动、同设备批量）、剔除后判定 |
| 刷收藏 / 互刷引用 | 账号去重、自引用不计、同一对玩家只计一次、抽样复核 |
| 创建者刷影响力 | 创建者只能建议，审定权在运营；变更留痕、可回滚 |
| 规则与既有规则冲突 | 发布前做同维度阈值重叠检测；冲突需运营裁决 |
| 规则过宽（人人可得） | 审核要求给出「预计达标人数占比」，过高需调整 |
| 规则过窄（无人达标） | 上线后 30 天无人达标 → 提示创建者复核 |
| 创建者互刷（你建规则我拿章） | 创建者不能获得自己规则的徽章（硬约束） |
| 恶意条件（卡隐私数据） | 条件只能使用注册维度与已授权字段，不能引用正文与他人隐私数据 |
| 规则滥用权力 | 社区可卸载徽章包；撤销记录透明，可申诉 |

## 9. 数据模型

```ts
type BadgeRule = {
  id: string;
  name: string;
  description: string;
  communityId?: string;            // 为空表示跨社区（包级）
  packId?: string;                 // 所属徽章包
  dimensionId: string;             // 注册维度
  condition: string;               // 声明式表达式，读取文章统计
  creators: BadgeCreator[];        // 多创建者
  version: number;                 // 每次变更 +1
  status: 'draft' | 'submitted' | 'published' | 'rejected' | 'deprecated';
  influence: number;               // 0..100，运营设定（唯一事实源）
  influenceUpdatedAt: string;
  influenceUpdatedBy: string;
};

type BadgeGrant = {
  id: string;
  userId: string;
  ruleId: string;
  ruleVersion: number;             // 快照：规则升级不影响历史
  communityId: string;
  awardedAt: string;
  evidence: Array<{ articleId: string; version: number }>;
  snapshot: {                      // 达标时的数据快照
    views: number;
    uniqueViews: number;
    savedBy: number;
    quotedBy: number;
    capturedAt: string;
  };
  rarity: number;
  hidden: boolean;
};

type BadgePack = {
  id: string;
  name: string;
  version: string;                 // semver
  maintainers: string[];           // userId
  ruleIds: string[];
  publishedAt?: string;
};
```

约束：

- `BadgeGrant.ruleVersion` 必须存在；已授予记录不随规则变更而改写。
- `creators` 中 `owner` ≥ 1，`reviewer` 不得与 owner / co-author 重复。
- 规则只能引用注册维度与允许的字段，**不能执行任意代码，也不能读取文章正文**。
- 创建者不能获得自己定义的规则授予的徽章（硬约束）。
- 达标快照只增不改；数据事后衰减不撤销已派发徽章（撤销只用于作弊与违规）。

## 10. 工程落点

| 阶段 | 能力 | 落点 |
| --- | --- | --- |
| M1 | 统计聚合（阅读 / 收藏 / 引用）+ 内置 5 维度 + 配置文件定义规则 + 单创建者（运营）+ 影响力配置 | `api/badges.ts`、`config/rules.influence`、统计任务 |
| M2 | 多创建者、草稿/提交/审核状态机、创建者展示 | 后台 + `api/badges.ts` 扩展 |
| M3 | 徽章包（安装/升级/回滚）、维度注册表 | 后台 + 规则引擎 |
| M4 | 审核队列、变更日志、创建者信誉、抽检、补发审计 | 后台 + 审计 |

客户端只读：规则、包、授予都由服务端返回，客户端渲染 `BadgeCard` / `BadgeDetail`，不含规则逻辑。

接口：

```
GET  /badge-packs                 // 可安装 / 已安装
POST /badge-rules                 // 创建 draft（需 moderator+ 或专家）
POST /badge-rules/:id/submit      // 提交审核
POST /badge-rules/:id/review      // 审核（reviewer）
POST /badge-rules/:id/influence   // 运营设定影响力（双人复核）
GET  /users/:id/badges            // 授予记录（含 ruleVersion + snapshot）
GET  /articles/:id/stats          // 文章统计（达标判定的输入）
```

## 11. 指标

| 层 | 指标 |
| --- | --- |
| 生态 | 创建者数、徽章包数、规则数、规则安装数（按社区） |
| 数据 | 达标率、达标人数分布、数据延迟（从达标到派发） |
| 质量 | 规则通过率、审核时长、上线 30 天无人达标率、规则撤销率 |
| 公平 | 各维度达标人数分布、创建者自授拦截次数、异常流量剔除率 |
| 治理 | 影响力建议采纳率、变更次数、回滚次数、补发次数 |

## 12. 已定决策与待验证假设

**徽章系统相关待定问题已于 2026-12-07 定稿**，完整结论见 [open-questions.md](open-questions.md)：

| 编号 | 结论 |
| --- | --- |
| D-01/D-02/D-03 | UV + 时长 ≥ 10s；T+1 稳定值判定；异常流量剔除后 7 天内可申诉补算 |
| D-08 | M2 前不开放玩家自建徽章，玩家走提案 |
| D-19 | owner 主责 + co-author 记过；信誉分 M3 实现 |
| D-20 | 只允许声明式条件，禁止任意代码；M4 再评估沙箱 |
| D-21 | 单社区 ≤ 10 个徽章包，冲突由运营裁决 |
| D-22 | 第三方 / 机构徽章暂不开放 |
| D-23 | 治理委员会：运营 + 社区管理员 + 外部评审，季度轮换 |

待验证假设：

| 假设 | 验证方式 | 通过标准 |
| --- | --- | --- |
| 数据达标派发不会导致「刷不动就不写」 | 首月创作数与达标率 | 创作数不低于基线，达标率 ≥ 15% |
| 10 分钟扫描 + T+1 判定无明显体感延迟 | 从达标到派发的时长 | P90 ≤ 24 小时 |
| 入门规则能让新人 7 天内拿到徽章 | 首枚徽章获取时长 | P50 ≤ 7 天 |

## 13. 术语

| 术语 | 含义 |
| --- | --- |
| 徽章规则 | 徽章的定义：维度 + 数据条件 + 创建者 + 影响力，可版本化 |
| 维度 | 可注册的评估口径（阅读 / 收藏 / 引用等），只负责算数 |
| 条件 | 声明式表达式，描述「数据达到什么才算达标」 |
| 达标 | 文章统计数据满足规则条件的时刻 |
| 徽章包 | 一组规则的集合，可安装到社区并升级 |
| 创建者 | 发起者 / 共同创建者 / 审核者，三者职责分离 |
| 达标快照 | 派发时记录的数据证据（阅读 / 收藏 / 引用），不可篡改 |

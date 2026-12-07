# 徽章系统设计文档

> **状态：进行中** ｜ 最后更新：2026-12-07
> 草案，含未验证假设与开放问题，**请勿作为实现依据**；状态规则见 [README.md](../README.md#文档状态)。

| 项 | 内容 |
| --- | --- |
| 状态 | 进行中 · 草案 v1（未定稿） |
| 最后更新 | 2026-12-07 |
| 读者 | 产品、服务端、客户端工程、运营、社区管理员 |
| 上游文档 | [product-vision.md](product-vision.md)（定义了「只有理性创作积累徽章」） |
| 关联文档 | [user-system.md](user-system.md)（创建者身份与权限）、[article-system.md](article-system.md)（文章是授予徽章的证据来源） |

> 徽章不是一张固定的表，而是一套**可扩展的规则体系**：徽章定义由多个创建者共同维护，
> 新维度、新规则、新徽章包可以通过配置扩展，不需要改代码、不需要发版。
> 这份文档定义徽章规则的对象模型、多创建者职责、扩展边界、创建审核流程与工程落点。

## 1. 设计目标

| 目标 | 说明 |
| --- | --- |
| 多创建者 | 一枚徽章可以由社区、领域专家、运营共同定义（发起者 + 共同创建者 + 审核者） |
| 可扩展 | 新增「维度 / 条件 / 徽章包」是配置行为，不改客户端、不重新发版 |
| 可治理 | 创建要审核，影响力由运营审定，规则变更留版本与日志 |
| 可追溯 | 每枚已授予徽章绑定「规则 + 版本 + 证据」，规则改了不篡改历史 |

## 2. 核心对象

```
BadgePack（徽章包，可安装到社区）
  └── BadgeRule（徽章规则 / 定义）         ← 多创建者维护、版本化
        ├── Dimension（维度，可注册扩展）
        ├── Condition（声明式条件表达式）
        ├── Creators[]（发起者 / 共同创建者 / 审核者）
        └── Influence（运营设定，唯一事实源）

BadgeGrant（授予记录）
  └── 绑定 ruleVersion + evidence（创作 id 列表）
```

| 对象 | 职责 | 关键字段 |
| --- | --- | --- |
| **BadgeRule** | 徽章定义：叫什么、按什么条件授予、谁创建 | `dimensionId`、`condition`、`creators[]`、`version`、`status` |
| **Dimension** | 可扩展的评估维度（产量 / 系列 / 影响 / 质量 / 持续 / 自定义） | `id`、`evaluator`、`inputSchema` |
| **BadgePack** | 一组徽章的集合，可被社区安装与升级 | `id`、`version`、`rules[]`、`maintainers[]` |
| **BadgeGrant** | 授予记录，绑定规则版本与证据 | `userId`、`ruleId`、`ruleVersion`、`evidence[]` |

## 3. 多创建者模型

```ts
type BadgeCreatorRole = 'owner' | 'co-author' | 'reviewer';

type BadgeCreator = {
  userId: string;
  role: BadgeCreatorRole;
  addedAt: string;
  // owner：发起并负责规则正确性
  // co-author：参与定义、可提议条件与文案
  // reviewer：审核发布，不能与自己创建的规则重合
};
```

规则：

- **至少一个 owner**；`co-author` 可多人（这就是「多个创建者」）；`reviewer` 由运营或社区管理员指派。
- **职责分离**：reviewer 不能同时是该规则的 owner / co-author（避免自己审自己）。
- **权限来源**：`owner` / `co-author` 需要具备 `moderator` 或以上角色，或通过运营认证的领域专家
  （见 [user-system.md](user-system.md) §6 权限矩阵）。
- **共同署名**：徽章详情页展示创建者（头像 + 昵称 + 角色），可追溯「这枚徽章是谁定义的」。
- **责任绑定**：规则被撤销或出现刷量事故时，创建者信誉分下降；信誉过低会暂停创建权限。
- **影响力**：创建者可提交**建议影响力**与理由，最终值仍由运营审定（见 §6）。

## 4. 扩展性设计

### 4.1 维度（Dimension）可注册

核心维度开箱即用：`volume`（产量）、`series`（系列）、`impact`（影响）、`quality`（质量）、
`consistency`（持续）。新增维度只需注册一个评估器，不改客户端：

```ts
type Dimension = {
  id: string;                       // 例如 'offline-event'
  name: string;
  input: 'creations' | 'expressions' | 'memberships';
  evaluate: (input: DimensionInput) => number;   // 返回可比较的数值
  window?: '7d' | '30d' | 'all';    // 默认评估窗口
};
```

示例：`offline-event`（线下活动参与次数）、`code-contribution`（被合并的 PR 数）、
`mentorship`（帮助新人次数）。**维度只负责算数，不负责判定通过与否**，判定交给规则条件。

### 4.2 条件（Condition）声明式

条件是一个可解释的表达式，禁止内嵌脚本：

```
condition = "count(creation, 30d) >= 3 AND citedBy(creation) >= 10"
          | "series.completed >= 1"
          | "quality.score >= 4.5 AND awards >= 1"
```

支持：

- 比较（`>=`、`<=`、`==`）与逻辑（`AND`、`OR`、`NOT`）；
- 时间窗（`7d` / `30d` / `90d` / `all`）；
- 聚合（`count`、`sum`、`max`、`distinct`）；
- 去重与排除（如自引用不计入 `citedBy`）。

约束：表达式必须可静态校验（语法 + 维度存在 + 字段合法），**不允许任意代码执行**（安全边界，
见 §11 开放问题 3）。

### 4.3 徽章包（BadgePack）

- 把一组相关规则打成包（如「跑步赛季包」= 晨跑者、配速向导、半马完赛），带 semver 版本。
- 社区可**安装 / 升级 / 卸载**徽章包；安装即生效（规则状态变为 published）。
- 升级采用「新增规则 + 标记旧规则 deprecated」，不修改已授予记录。
- 包可以有多个维护者（maintainers），与规则的 creators 分离：包管发布，规则管条件。

## 5. 创建与审核流程

```
draft ──提交──▶ submitted ──审核──▶ published
  ▲                 │                  │
  └────打回─────────┘                  ▼
   （rejected）                     deprecated（被新版本替代）
```

- **谁能创建**：社区 owner / moderator、认证领域专家；平台运营可直接创建官方徽章。
  普通玩家不能直接创建，只能**提案**（发在社区里，由管理员采纳为 draft）。
- **审核项**：条件可计算、证据可获取、与已有规则不冲突（同维度阈值重叠）、反刷风险、
  影响力建议是否合理、是否需要抽检。
- **发布**：规则进入 `published`，社区内的玩家从此可被授予；**不追溯**授予历史
  （除非运营显式执行「补发」，需记审计）。
- **下线**：`deprecated` 只停止新授予，已授予的徽章保留并按当前影响力继续参与印象排序。

## 6. 影响力与多创建者的关系

- 影响力是**规则级**属性（见 [product-vision.md](product-vision.md) §5.3），同一规则的所有授予共享。
- 创建者（owner / co-author）可在提交时附带**建议值**与理由；运营可以采纳、调整或拒绝。
- 最终值只能由运营设定，**双人复核**后发布，写入 `InfluenceChangeLog`（含 ruleId 与版本）。
- 规则升版本时，影响力默认沿用上一版本；运营可单独调整。

## 7. 反滥用（徽章规则侧）

| 风险 | 对策 |
| --- | --- |
| 创建者刷影响力 | 创建者只能建议，审定权在运营；变更留痕、可回滚 |
| 规则与既有规则冲突 | 发布前做同维度阈值重叠检测；冲突需运营裁决 |
| 规则过宽（人人可得） | 审核要求给出「预计获得人数占比」，过高需调整 |
| 规则过窄（无人可得） | 上线后 30 天无人获得 → 提示创建者复核 |
| 创建者互刷（你建规则我拿章） | 创建者不能获得自己规则的徽章（硬约束） |
| 恶意条件（卡隐私数据） | 条件只能使用注册维度与已授权字段，不能引用他人隐私数据 |
| 规则滥用权力 | 社区可卸载徽章包；撤销记录透明，可申诉 |

## 8. 数据模型草案

```ts
type BadgeRule = {
  id: string;
  name: string;
  description: string;
  communityId?: string;            // 为空表示跨社区（包级）
  packId?: string;                 // 所属徽章包
  dimensionId: string;             // 注册维度
  condition: string;               // 声明式表达式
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
  evidence: string[];              // 创作 id（只允许 type = 'reason'）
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
- 规则只能引用注册维度与允许的字段，**不能执行任意代码**。
- 创建者不能获得自己定义的规则授予的徽章（硬约束）。

## 9. 工程落点

| 阶段 | 能力 | 落点 |
| --- | --- | --- |
| M1 | 内置 5 个维度 + 配置文件定义规则 + 单创建者（运营）+ 影响力配置 | `api/badges.ts`、`config/rules.influence` |
| M2 | 多创建者、草稿/提交/审核状态机、创建者展示 | 后台 + `api/badges.ts` 扩展 |
| M3 | 徽章包（安装/升级/回滚）、维度注册表 | 后台 + 规则引擎 |
| M4 | 审核队列、变更日志、创建者信誉、抽检 | 后台 + 审计 |

客户端只读：规则、包、授予都由服务端返回，客户端渲染 `BadgeCard` / `BadgeDetail`，不含规则逻辑。

接口草案：

```
GET  /badge-packs                 // 可安装 / 已安装
POST /badge-rules                 // 创建 draft（需 moderator+ 或专家）
POST /badge-rules/:id/submit      // 提交审核
POST /badge-rules/:id/review      // 审核（reviewer）
POST /badge-rules/:id/influence   // 运营设定影响力（双人复核）
GET  /users/:id/badges            // 授予记录（含 ruleVersion）
```

## 10. 指标

| 层 | 指标 |
| --- | --- |
| 生态 | 创建者数、徽章包数、规则数、规则安装数（按社区） |
| 质量 | 规则通过率、审核时长、上线 30 天无人获得率、规则撤销率 |
| 公平 | 各维度获得人数分布、创建者自授徽章拦截次数 |
| 治理 | 影响力建议采纳率、变更次数、回滚次数 |

## 11. 开放问题

1. **谁能创建**：是否向普通玩家开放「自建徽章」？门槛与审核成本如何平衡？
2. **多创建者的责任**：规则出问题时，是 owner 承担还是全员连带？创建者信誉分如何计算与恢复？
3. **规则引擎的边界**：条件是否只允许声明式 DSL，还是允许沙箱化的脚本（如 Wren / Lua）？安全与表达力如何取舍？
4. **规则升级**：升级后是否对已授予记录「重算」？当前设计是不重算（历史不可变），但可能出现「旧规则下的徽章价值更高」的争议。
5. **徽章包上限**：一个社区最多能装多少包？包与包之间规则冲突怎么裁决？
6. **跨社区共享**：包级规则（communityId 为空）在不同社区的影响力是否应该不同？
7. **第三方创建**：是否允许品牌/机构创建官方合作徽章？涉及商业合作与审核责任。

## 12. 术语

| 术语 | 含义 |
| --- | --- |
| 徽章规则 | 徽章的定义：维度 + 条件 + 创建者 + 影响力，可版本化 |
| 维度 | 可注册的评估口径，只负责算数 |
| 条件 | 声明式表达式，描述「达到什么才算获得」 |
| 徽章包 | 一组规则的集合，可安装到社区并升级 |
| 创建者 | 发起者 / 共同创建者 / 审核者，三者职责分离 |
| 授予记录 | 某玩家因满足规则而获得的徽章，绑定规则版本与证据 |

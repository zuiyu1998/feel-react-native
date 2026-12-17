# 文档索引

> **状态：已完成** ｜ 最后更新：2026-12-12
> 本文件是索引，负责维护文档清单与状态；状态规则见下方「文档状态」。

项目文档按**设计与技术**两类分目录存放：

```
docs/
  README.md          索引（本文件）
  design/            设计与产品决策：做什么、为什么、给谁
  engineering/       技术实现与规范：怎么做、怎么查错
  contracts/         契约子仓库：openapi.yaml、data-model、endpoints、CHANGELOG
  collaboration/     多人协作：流程、所有权、DoD
  ai/                AI 生成规范：上下文、提示词、前端 / 后端规则
```

> 根目录的 [README](../README.md) 只保留快速开始与技术栈概览。

## 文档状态

**只有状态为「已完成」的文档才可以使用** —— 实现、评审、对外说明都以它为准。
其余状态只能参考，不能据此写代码或做承诺。

| 状态      | 含义                                            | 能否使用                 |
| --------- | ----------------------------------------------- | ------------------------ |
| ✅ 已完成 | 内容已逐条对齐当前代码 / 结论，经核对或评审定稿 | **可以**                 |
| 🚧 进行中 | 正在编写，或结论未定，可能含未验证假设          | **不可以**               |
| ⛔ 已废除 | 被替代或前提失效，仅保留历史追溯                | **不可以**，请看替代文档 |

流转规则：

1. 新文档一律从 **进行中** 开始，在开头写状态块（`状态：已完成 / 进行中 / 已废除`）和最后更新日期。
2. **进行中 → 已完成**：与代码逐条核对或通过评审后，同时更新本索引与根 README 的表格。
3. **已完成 → 进行中**：代码改动让文档暂时失真时，先降级再补写，避免有人照着错的写。
4. **已完成 → 已废除**：被新文档替代时改为已废除，在索引里注明替代文档，**文件不删除**。
5. 已废除的文档要复用，先恢复为 **进行中** 并重新核对，不允许直接改回已完成。

校验：`npm run docs:check` 检查每份文档是否声明状态，以及本索引 / 根 README 的登记是否一致，不一致即失败。

## 设计（docs/design/）

回答「做什么、为什么、给谁」：产品愿景、用户系统等决策性内容。**这些文档定稿前不可作为实现依据。**
页面级设计统一放在 `design/screens/`，每个页面一份，见下方「页面设计」。

| 文档                                                 | 状态   | 适用场景                                                                                                                                   |
| ---------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [design/product-vision.md](design/product-vision.md) | 已完成 | 产品愿景：垂直社区、文章数据（阅读/收藏/引用）达标后派发徽章、运营设定影响力，前 20 枚在详情页构成第一印象；信息架构与路线图（动手前先读） |
| [design/user-system.md](design/user-system.md)       | 已完成 | 用户系统：账号 / 玩家 / 社区身份、认证与会话、权限矩阵、生命周期与合规（整个 App 的地基）                                                  |
| [design/badge-system.md](design/badge-system.md)     | 已完成 | 徽章系统：数据达标派发、多创建者、可扩展维度与条件、徽章包、审核状态机与规则引擎边界                                                       |
| [design/article-system.md](design/article-system.md) | 已完成 | 文章创作系统：草稿与发布、版本与系列、站内引用与统计数据、审核与 AI 标注（发布不产徽章）                                                   |
| [design/open-questions.md](design/open-questions.md) | 已完成 | 决策记录：27 条已定结论（P0/P1/P2）+ 5 条待验证假设 + 决策机制                                                                             |
| [design/mvp-scope.md](design/mvp-scope.md)           | 已完成 | MVP 范围与实施评估：单社区 + 纯客户端 + mock 数据、不做私信/后端，含 mock 架构、里程碑与验收指标                                           |

### 页面设计（docs/design/screens/）

每个页面一份设计文档：入口 / 出口、页面结构、数据与组件、状态、验收标准。

| 文档                                                                     | 状态   | 说明                                                                        |
| ------------------------------------------------------------------------ | ------ | --------------------------------------------------------------------------- |
| [design/screens/community.md](design/screens/community.md)               | 已完成 | 社区 Tab：无默认头，我的社区入口网格 + 发现新社区（搜索/加入）+ 排行榜 TOP3 |
| [design/screens/communities.md](design/screens/communities.md)           | 已完成 | 社区列表：搜索、加入、查看、创建入口                                        |
| [design/screens/community-detail.md](design/screens/community-detail.md) | 已完成 | 社区详情：复用社区首页主体，从列表/创建后进入                               |
| [design/screens/create-community.md](design/screens/create-community.md) | 已完成 | 创建社区：名称/简介/规则/头像色，创建者为 owner                             |
| [design/screens/community-manage.md](design/screens/community-manage.md) | 已完成 | 社区管理：资料、公告、置顶/精选、角色/移除/禁言/封禁/转让                   |
| [design/screens/questions.md](design/screens/questions.md)               | 已完成 | 问答列表：问题卡片（最新/热门），入口「提问」                               |
| [design/screens/question-detail.md](design/screens/question-detail.md)   | 已完成 | 问题详情：问题卡片 + 全部回答（下滑分页）+ 回答内互动与独立评论弹窗         |
| [design/screens/ask-question.md](design/screens/ask-question.md)         | 已完成 | 提问：标题 + 描述，发布为 question 作品                                     |
| [design/screens/write-answer.md](design/screens/write-answer.md)         | 已完成 | 写回答：正文填写，自动标题，发布为 answer 作品                              |
| [design/screens/person-detail.md](design/screens/person-detail.md)       | 已完成 | 用户详情：第一印象前 20 + 三档反馈 + 已连接状态                             |
| [design/screens/settings.md](design/screens/settings.md)                 | 已完成 | 设置：账号、主题、通知、重置演示数据                                        |
| [design/screens/editor.md](design/screens/editor.md)                     | 已废除 | 写文章：块级编辑、草稿、发布检查                                            |
| [design/screens/article-detail.md](design/screens/article-detail.md)     | 已完成 | 作品详情：真实封面 / 作者 / 正文 / 收藏·点赞·评论操作栏 / 楼中楼            |
| [design/screens/badge-detail.md](design/screens/badge-detail.md)         | 已完成 | 徽章详情：规则、达标快照、证据、影响力                                      |
| [design/screens/my-profile.md](design/screens/my-profile.md)             | 已完成 | 我的：B 站式个人中心（数据三格 / 徽章墙 / 快捷入口 / 游客登录）             |
| [design/screens/recommended.md](design/screens/recommended.md)           | 已完成 | 推荐：双列封面流（图文 / 视频），点作者进第一印象                           |
| [design/screens/activity.md](design/screens/activity.md)                 | 已完成 | 动态：作品封面/摘要/数据与徽章详情，支持类型筛选                            |
| [design/screens/login.md](design/screens/login.md)                       | 已完成 | 登录：手机号 + 密码（忘记密码 / 去注册），游客可浏览                        |
| [design/screens/splash.md](design/screens/splash.md)                     | 已完成 | 启动屏：react-native-bootsplash 原生启动屏 + 就绪后淡出隐藏                 |
| [design/screens/register.md](design/screens/register.md)                 | 已完成 | 注册：手机号 + 昵称 + 密码，自动登录，注销后可重注册                        |
| [design/screens/reset-password.md](design/screens/reset-password.md)     | 已完成 | 重置密码：手机号 + 验证码（演示 123456）+ 新密码                            |
| [design/screens/change-password.md](design/screens/change-password.md)   | 已完成 | 修改密码：校验当前密码，设置 8–64 位新密码                                  |
| [design/screens/edit-profile.md](design/screens/edit-profile.md)         | 已完成 | 编辑资料：昵称（30 天限改）+ 头像颜色                                       |
| [design/screens/connections.md](design/screens/connections.md)           | 已废除 | 已连接：双向成立结果页（MVP 无对话）                                        |
| [design/screens/dev-panel.md](design/screens/dev-panel.md)               | 已完成 | 开发面板：模拟阅读、推进一天、重置数据                                      |

## 技术（docs/engineering/）

回答「怎么做、怎么查错」：架构、路由、状态、UI、测试、原生与开发约定。**已完成的技术文档可作为实现依据。**

| 文档                                                                     | 状态   | 适用场景                                                                           |
| ------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------------------------- |
| [engineering/architecture.md](engineering/architecture.md)               | 已完成 | 整体分层、目录职责、一次请求的完整链路                                             |
| [engineering/navigation.md](engineering/navigation.md)                   | 已完成 | 新增页面 / Tab、传参、类型、深链                                                   |
| [engineering/state-management.md](engineering/state-management.md)       | 已完成 | 状态该放 Query 还是 Zustand、缓存 / 持久化 / 乐观更新                              |
| [engineering/ui.md](engineering/ui.md)                                   | 已完成 | 改主题、加图标、复用公共组件                                                       |
| [engineering/testing.md](engineering/testing.md)                         | 已完成 | 写单测、Jest 报错排查                                                              |
| [engineering/native-setup.md](engineering/native-setup.md)               | 已完成 | 环境要求、原生改动、构建失败排查                                                   |
| [engineering/backend-integration.md](engineering/backend-integration.md) | 已完成 | 真实后端接入：mock/http 切换、可配置地址、token 与错误映射、本地后端运行、契约覆盖 |
| [engineering/conventions.md](engineering/conventions.md)                 | 已完成 | 命名、导入顺序、提交规范、Code Review 清单                                         |

## 契约仓库（docs/contracts/）

前后端共享契约子仓库（见 [contracts/README.md](contracts/README.md)）；契约变更必须先改这里。

| 文档                                                       | 状态   | 适用场景                                            |
| ---------------------------------------------------------- | ------ | --------------------------------------------------- |
| [contracts/README.md](contracts/README.md)                 | 已完成 | 子仓库定位、版本与兼容、变更流程、转 submodule 说明 |
| [contracts/openapi.yaml](contracts/openapi.yaml)           | 已完成 | OpenAPI 3.1 契约（23 端点 / 17 schema）             |
| [contracts/data-model.md](contracts/data-model.md)         | 已完成 | 共享实体、语义与不变量                              |
| [contracts/endpoints.md](contracts/endpoints.md)           | 已完成 | 端点映射、错误码、关键语义                          |
| [contracts/business-rules.md](contracts/business-rules.md) | 已完成 | 业务规则：UV、评论、徽章、动态、列表上限            |
| [contracts/authorization.md](contracts/authorization.md)   | 已完成 | 权限矩阵与鉴权错误语义                              |
| [contracts/CHANGELOG.md](contracts/CHANGELOG.md)           | 已完成 | 契约版本与变更记录                                  |

## 协作（docs/collaboration/）

多人 + AI 并行时的分工与冲突避免。

| 文档                                                     | 状态   | 适用场景                                              |
| -------------------------------------------------------- | ------ | ----------------------------------------------------- |
| [collaboration/README.md](collaboration/README.md)       | 已完成 | 角色、工作流、分支 / PR、Definition of Done、评审清单 |
| [collaboration/ownership.md](collaboration/ownership.md) | 已完成 | 模块所有权、并行拆分、冲突高发区                      |

## AI 生成（docs/ai/）

代码由 AI 生成时的必读规范。

| 文档                             | 状态   | 适用场景                               |
| -------------------------------- | ------ | -------------------------------------- |
| [ai/README.md](ai/README.md)     | 已完成 | 分工、上下文装载、提示词模板、硬性规则 |
| [ai/frontend.md](ai/frontend.md) | 已完成 | 前端分层、页面模板、交互细节、验收清单 |
| [ai/backend.md](ai/backend.md)   | 已完成 | 后端技术形态、实现顺序、契约测试、迁移 |

## 已废除

| 原文档                                                         | 状态            | 替代 / 说明                                                                                                    |
| -------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------- |
| [design/screens/editor.md](design/screens/editor.md)           | 2026-12-08 取消 | MVP 不实现文章编辑器，文章来自种子数据；编辑器留待 v1.1（见 [article-system](design/article-system.md) §3/§4） |
| [design/screens/connections.md](design/screens/connections.md) | 2026-12-08 取消 | MVP 不提供已连接列表；双向连接状态只在用户详情页展示（[mvp-scope](design/mvp-scope.md) §1）                    |

## 约定

- **分类**：设计文档写「为什么、给谁、做成什么样」；技术文档写「怎么实现、怎么验证、怎么排错」。
  拿不准时看读者：产品/设计/运营为主要读者的放 `design/`，工程为主要读者的放 `engineering/`。
- 正文用中文，代码、命令、报错信息保持原样（方便搜索）。
- 每份文档开头必须有状态块与最后更新日期，否则 `docs:check` 失败。
- 每份文档开头一句话说明「这份文档解决什么问题」。
- 新增文档后，在对应分类的表格里补一行，并在根 README 的「文档」表格里补一行（状态要一致）。
- 文档描述的是**当前代码的真实行为**；代码变了就同步改文档，不要留着过期示例。

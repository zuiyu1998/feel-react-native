# 接口契约（API Contract）

> **状态：已完成** ｜ 最后更新：2026-12-12
> 前后端与 AI 生成共同遵守的唯一接口事实来源。状态规则见 [../README.md](../README.md#文档状态)。

## 1. 原则

1. **契约先行**：接口以 [openapi.yaml](openapi.yaml) 为唯一事实来源；mock（`src/mock`）是它的参考实现。
2. **mock 与契约同签名**：`src/mock/services.ts` 的每个函数必须对应 OpenAPI 的一个 operation；接真实后端时只替换实现。
3. **前端只通过 `src/api/*` 访问数据**：页面不直接调用 `services`，不直接读写 AsyncStorage。
4. **变更顺序**：改 `openapi.yaml` → 改 mock → 改 hooks → 改页面 → 跑契约/单测；不允许只改一端。
5. **向后兼容**：v1 内新增字段必须可选；破坏性变更升 v2 并走评审。

## 2. 通用约定

| 项       | 约定                                                      |
| -------- | --------------------------------------------------------- |
| Base URL | `/api/v1`（mock 无网络层，函数即接口）                    |
| 认证     | `Authorization: Bearer <token>`；mock 用 `signedIn` 模拟  |
| 内容类型 | `application/json; charset=utf-8`                         |
| 时间     | ISO-8601 UTC 字符串，如 `2026-12-12T08:00:00.000Z`        |
| ID       | 字符串（`u1` / `a1` / `v1` / `c1` / `grant-*`）           |
| 错误     | `{ "code": "string", "message": "string" }`，HTTP 4xx/5xx |
| 列表     | 默认按业务规则排序、有上限（推荐 20、动态 30、评论全量）  |
| 分页     | v1 不做分页；列表上限由接口定义                           |

### 错误码

| code                                 | 场景                   |
| ------------------------------------ | ---------------------- |
| `unauthorized`                       | 未登录执行写操作       |
| `invalid_phone`                      | 手机号格式错误         |
| `nickname_taken` / `nickname_locked` | 昵称重复 / 30 天内已改 |
| `not_found`                          | 作品、评论、徽章不存在 |
| `forbidden`                          | 删除他人评论           |
| `comment_empty` / `comment_too_long` | 评论校验失败           |
| `like_requires_login`                | 游客点赞               |

## 3. 端点总览

| 方法 & 路径                        | mock service               | 前端 hook                | 页面          |
| ---------------------------------- | -------------------------- | ------------------------ | ------------- |
| `GET /session`                     | `fetchSession`             | `useSession`             | 全局          |
| `POST /auth/login`                 | `login`                    | `useLogin`               | Login         |
| `POST /auth/logout`                | `logout`                   | `useLogout`              | MyProfile     |
| `PATCH /me`                        | `updateProfile`            | `useUpdateProfile`       | EditProfile   |
| `GET /me`                          | `fetchMyProfile`           | `useMyProfile`           | MyProfile     |
| `GET /me/works`                    | `fetchMyArticles`          | `useMyArticles`          | DevPanel      |
| `POST /dev/switch-user`            | `switchUser`               | `useSwitchUser`          | DevPanel      |
| `GET /community/members`           | `fetchCommunityMembers`    | `useCommunityMembers`    | Community     |
| `GET /community/works`             | `fetchCommunityArticles`   | `useCommunityArticles`   | Community     |
| `GET /community/works/recommended` | `fetchRecommendedArticles` | `useRecommendedArticles` | Recommended   |
| `GET /works/{id}`                  | `fetchArticle`             | `useArticle`             | ArticleDetail |
| `POST /works/{id}/views`           | `recordArticleView`        | `useRecordArticleView`   | ArticleDetail |
| `PUT /works/{id}/save`             | `toggleArticleSave`        | `useToggleArticleSave`   | ArticleDetail |
| `PUT /works/{id}/like`             | `toggleArticleLike`        | `useToggleArticleLike`   | ArticleDetail |
| `GET /works/{id}/comments`         | `fetchArticleComments`     | `useArticleComments`     | ArticleDetail |
| `POST /works/{id}/comments`        | `addComment`               | `useAddComment`          | ArticleDetail |
| `DELETE /comments/{id}`            | `deleteComment`            | `useDeleteComment`       | ArticleDetail |
| `GET /users/{id}`                  | `fetchPersonDetail`        | `usePersonDetail`        | PersonDetail  |
| `POST /users/{id}/reactions`       | `sendFeedback`             | `useFeedback`            | PersonDetail  |
| `GET /badges/{grantId}`            | `fetchBadgeDetail`         | `useBadgeDetail`         | BadgeDetail   |
| `GET /me/badges`                   | `fetchMyBadges`            | `useMyBadges`            | DevPanel      |
| `GET /activity`                    | `fetchActivityFeed`        | `useActivityFeed`        | Activity      |
| `POST /dev/simulate-reads`         | `simulateReads`            | `useSimulateReads`       | DevPanel      |
| `POST /dev/advance-day`            | `advanceDay`               | `useAdvanceDay`          | DevPanel      |
| `POST /dev/reset`                  | `resetMockData`            | `useResetMockData`       | Settings      |

> 完整字段见 [openapi.yaml](openapi.yaml)；实体定义见 [data-model.md](data-model.md)。

## 4. 关键语义

- **UV**：`POST /works/{id}/views` 同账号同天只计一次，返回 `{ counted }`。
- **点赞/收藏**：`PUT` 为幂等切换语义（v1 用 toggle），返回最新状态与计数。
- **评论**：两层楼中楼；`parentId` 指向一级评论，`replyToUserId` 用于「回复 @昵称」；删除一级评论级联删除回复。
- **T+1 派发**：`POST /dev/advance-day` 只用于演示；真实后端由定时任务在 T+1 聚合后派发。
- **徽章不可隐藏**：没有隐藏/取消隐藏接口（v14 决策）。

## 5. 变更流程（多人协作）

1. 修改 `openapi.yaml` 开 PR（标注破坏性变更）；
2. 同一 PR 更新 `src/mock/services.ts` 与 hooks；
3. 前端与后端分别按契约生成实现（见 [ai/backend.md](../ai/backend.md)）；
4. 契约测试（mock 与后端响应逐字段对比）通过后合并；
5. 更新本文档端点表与 `data-model.md`。

## 6. 版本记录

| 版本 | 日期       | 变化                                               |
| ---- | ---------- | -------------------------------------------------- |
| v1   | 2026-12-12 | 初始契约：认证、社区、作品、评论、徽章、动态、资料 |

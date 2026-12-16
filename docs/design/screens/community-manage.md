# 社区管理（CommunityManageScreen）

> **状态：已完成** ｜ 最后更新：2026-12-16
> 与当前代码一致，可作为实现依据。状态规则见 [../../README.md](../../README.md#状态)。

| 项       | 内容                                                                                                                    |
| -------- | ----------------------------------------------------------------------------------------------------------------------- |
| 路由     | Stack `CommunityManage`（参数 `{ communityId }`）                                                                       |
| 入口     | 社区首页/详情「社区管理」（owner/admin/moderator 或平台运营可见）                                                       |
| 出口     | 操作完成后查询自动刷新，留在本页                                                                                        |
| 数据     | `useCommunity`、`useAnnouncements`、`useCommunityMembersOf`、`useCommunityWorks` + 社区管理 mutations（契约 v5.1/v5.2） |
| 关联需求 | [open-questions](../open-questions.md) D-41                                                                             |

## 1. 权限

- 无权限：`StateView`「没有管理权限」；
- owner / admin / 平台 operator：可编辑资料、管理公告、置顶/精选、角色、移除、封禁、禁言、转让；
- 社区 moderator：仅可禁言/解除禁言；
- admin（非 owner/operator）：只能管理 member/moderator 角色，且不能把成员设为 admin 或管理 admin 目标。

## 2. 页面结构

```
社区状态   活跃中 / 已归档只读（禁止加入、发帖、导入、评论、发布） [归档社区 / 取消归档]
社区资料   [名称] [简介] [规则] [头像色 8 色] [保存社区资料]
公告管理   公告列表（置顶标记 / 删除）+ [标题][正文][☐置顶公告] [发布公告]
置顶与精选 社区作品列表，每条 [置顶/取消置顶] [精选/取消精选]
成员管理   成员卡片（姓名、角色、徽章数）→ 点选后出现操作面板：
           [设为成员][设为版主][设为管理员][移除成员][封禁][转让 owner]
           [禁言 1 小时][禁言 1 天][解除禁言][解除封禁]
处分记录   禁言/封禁记录列表（用户、状态、原因）[解除封禁][解除禁言]
```

## 3. 交互与限制

- 删除公告、移除成员、封禁、转让 owner 均二次确认（Alert）；
- 置顶每社区最多 3 篇，超出由服务端 409 提示；
- owner 不能被管理（不可改角色/移除/禁言/封禁），需先转让 owner；
- 转让 owner 后原 owner 自动变为 admin，当前用户权限即时刷新；
- 主社区成员无其他已加入社区时，移除/封禁会被服务端拒绝并提示；
- 操作失败统一 `Alert` 展示服务端消息；
- 归档/取消归档需二次确认；归档后社区只读，禁止加入、发帖、导入、评论与发布；
- 处分记录来自 `GET /communities/{id}/bans`，可解除禁言/解除封禁；
- 无权操作（非 owner/admin/mod/operator）显示无权限页。

## 4. 契约对应

- 资料：`PATCH /communities/{id}`；
- 公告：`GET/POST /communities/{id}/announcements`、`PATCH/DELETE /communities/{id}/announcements/{announcementId}`；
- 置顶/精选：`POST /communities/{id}/pins`、`DELETE /communities/{id}/pins/{workId}?kind=`；
- 成员：`PATCH /members/{userId}/role`、`DELETE /members/{userId}`、`PUT /owner`；
- 处分：`POST/DELETE /members/{userId}/mute`、`POST /bans`、`DELETE /bans/{userId}`；
- 归档：`POST /communities/{id}/archive`、`POST /communities/{id}/unarchive`；
- 处分列表：`GET /communities/{id}/bans`。

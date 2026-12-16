# 社区详情（CommunityDetailScreen）

> **状态：已完成** ｜ 最后更新：2026-12-16
> 与当前代码一致，可作为实现依据。状态规则见 [../../README.md](../../README.md#状态)。

| 项       | 内容                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| 路由     | Stack `CommunityDetail`（参数 `{ communityId }`）                                                            |
| 入口     | 社区列表卡片/「查看」、创建社区成功                                                                          |
| 出口     | 同 `CommunityView`：作品详情、第一印象、社区管理、登录                                                       |
| 数据     | 复用 `CommunityView`（`useCommunity` / `useCommunityStats` / `useCommunityMembersOf` / `useCommunityWorks`） |
| 关联需求 | [open-questions](../open-questions.md) D-41                                                                  |

## 说明

- 页面与社区 Tab 主体一致（`CommunityView`），用于从发现列表/创建成功后直接查看某个社区；
- 支持加入/退出、精选/置顶/最新作品、最新公告、成员预览与管理入口；
- 不在页面内切换其他社区（返回列表或社区 Tab 切换）。

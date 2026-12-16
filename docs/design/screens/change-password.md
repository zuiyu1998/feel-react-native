# 修改密码（ChangePasswordScreen）

> **状态：已完成** ｜ 最后更新：2026-12-16
> 与当前代码一致，可作为实现依据。状态规则见 [../../README.md](../../README.md#状态)。

| 项       | 内容                                                                                                      |
| -------- | --------------------------------------------------------------------------------------------------------- |
| 路由     | Stack `ChangePassword`（无参数）                                                                          |
| 入口     | 设置页 → 账号安全 →「修改密码」                                                                           |
| 出口     | 成功 `Alert` 后 `goBack()` 回设置页                                                                       |
| 数据     | `useSession()`、`useChangePassword()`（契约 `PATCH /me/password`：`{ currentPassword, newPassword }`）    |
| 关联需求 | [user-system](../user-system.md) §5、[settings](settings.md)、[open-questions](../open-questions.md) D-40 |

## 1. 目标

- 已登录用户校验当前密码后设置新密码（8–64 字符）；
- 修改成功后保留当前会话、撤销其他会话。

## 2. 页面结构

```
┌──────────────────────────────┐
│ 修改密码                        │
│ 当前密码 [ 当前密码            ] │
│ 新密码   [ 8–64 个字符        ] │
│ 确认新密码 [ 再输入一次 ]        │
│ [ 确认修改 ]                    │
└──────────────────────────────┘
```

## 3. 交互与状态

| 状态                     | 表现                                             |
| ------------------------ | ------------------------------------------------ |
| 未登录                   | StateView 提示「去登录」                         |
| 当前密码为空             | `Alert`「请输入当前密码」                        |
| 新密码 8–64 / 两次不一致 | `Alert` 提示                                     |
| 当前密码错误             | `Alert` 服务器消息（`invalid_current_password`） |
| 成功                     | 提示「已修改」，返回设置页；当前 token 继续可用  |

## 4. 契约与实现

- `PATCH /me/password { currentPassword, newPassword }` → 204；
- 需登录（401）；当前密码错误 `400 invalid_current_password`；新密码不合规 `400 invalid_password`。

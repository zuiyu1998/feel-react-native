# 真实后端接入（Backend Integration）

> **状态：已完成** ｜ 最后更新：2026-12-15
> 说明 App 如何从本地 Mock 切换到真实 HTTP 后端（axios 实现），以及后端地址如何配置。状态规则见 [../README.md](../README.md#状态)。

## 1. 两种数据来源

| 模式               | 说明                                                                                | 实现在                                  |
| ------------------ | ----------------------------------------------------------------------------------- | --------------------------------------- |
| `mock`（默认）     | 纯本地、不联网，使用内置演示数据；便于离线演示与单测                                | `src/mock/services.ts`                  |
| `http`（真实后端） | 按 [docs/contracts/openapi.yaml](../contracts/openapi.yaml)（v5.5.0）调用 HTTP 接口 | `src/api/http.ts` + `src/api/remote.ts` |

页面与 hooks 只从 `src/api/services.ts`（门面）取数据；门面按设置里的 `backendMode` 在两套实现间切换，函数签名完全一致。

```
页面 → src/api/* hooks → src/api/services.ts（门面）
                              ├─ mock  → src/mock/services.ts（AsyncStorage 本地库）
                              └─ http  → src/api/remote.ts → src/api/http.ts（axios + Bearer）
```

## 2. 可配置项

设置页「后端（数据来源）」提供：

- **数据来源**：`本地 Mock` / `真实后端` 切换；
- **后端地址**：默认 `http://139.196.201.132:8080/api/v1`（线上部署；本地调试可改为 `http://10.0.2.2:8080/api/v1` 让模拟器访问宿主机 8080，或局域网 IP）；
- **测试连接**：请求 `GET /session`，成功提示当前会话（游客或昵称），失败提示网络/状态码；
- **保存地址**：校验 `http(s)://` 前缀并持久化；
- **恢复默认**：回到 [src/config.ts](../../src/config.ts) 中的 `DEFAULT_API_BASE_URL`。

默认地址集中定义在 `src/config.ts`（`APP_CONFIG.defaultApiBaseUrl`，默认 `http://139.196.201.132:8080/api/v1`）；首次安装或恢复默认时使用该值，运行时在设置页覆盖后以 AsyncStorage 中的值为准。

两者都持久化在 `feel/settings`（AsyncStorage，`useSettingsStore`），重启保留；切换模式或地址会清空 React Query 缓存并重新请求会话。

- 真机调试：改成宿主机局域网 IP，如 `http://192.168.1.10:8080/api/v1`（手机与电脑同一局域网）。
- 线上环境：使用 HTTPS 地址；Release 包当前允许明文 HTTP 以便连接本地后端（`AndroidManifest.xml` `usesCleartextTraffic="true"`），上线前应改为仅 HTTPS。

## 3. 认证与错误

- 密码登录 `POST /auth/login { phone, password }`、密码注册 `POST /auth/register { phone, nickname, password }`、重置 `POST /auth/password/reset`、修改 `PATCH /me/password`（密码 8–64 字符）；
- 登录 / 注册成功返回 `Session.token`，写入 `AsyncStorage`（`feel/auth-token`），后续请求自动带 `Authorization: Bearer <token>`；
- 登出 / 注销会清空 token；`GET /session` 返回未登录时也清空；
- 错误体 `{ code, message }` 映射为 `ApiError`（message 直接展示给用户）；网络失败/超时（15s）提示「无法连接后端（网络不可达/请求超时）：<baseUrl>」；
- `204` 响应返回 `undefined`；GET 列表参数自动拼接 `limit/cursor/status`（忽略空值）。

## 4. 真实后端运行

后端仓库：[zuiyu1998/feel](https://github.com/zuiyu1998/feel)（Rust，需实现契约 v5.5.0；历史版本实现到 v4.6）。

本地运行（需 Rust 1.85+ 与 PostgreSQL；本机 PostgreSQL 15 示例）：

```powershell
# 一次性本地库（端口 55432）
$pg = 'C:\Program Files\PostgreSQL\15\bin'
& "$pg\initdb.exe" -D .dev\pgdata -U feel -A trust -E UTF8
& "$pg\postgres.exe" -D .dev\pgdata -p 55432          # 前台运行
& "$pg\createdb.exe" -h 127.0.0.1 -p 55432 -U feel feel

# 后端仓库
$env:DATABASE_URL = 'postgres://feel@127.0.0.1:55432/feel'
$env:ENABLE_DEV_API = 'true'        # 需要 /dev/* 演示接口时（release 二进制需 --features dev-api）
$env:RATE_LIMIT_PER_MINUTE = '0'    # 本地联调关闭限流
cargo run -- seed
cargo run
```

冒烟：`curl http://127.0.0.1:8080/healthz`。App 设置页切到「真实后端」，地址填 `http://139.196.201.132:8080/api/v1`，点「测试连接」应显示「已连接 · 当前为游客会话」。

演示账号以 `cargo run -- seed` 为准（`13800000001`–`13800000004`，统一演示密码 `feel-demo-123456`）；新用户可在 App 用手机号 + 昵称 + 密码注册；忘记密码重置使用演示验证码 `123456`。

## 5. 契约覆盖

`src/api/remote.ts` 覆盖契约 v5.5.0 中 App 使用的全部接口（含多社区、社区角色、公告/置顶、成员管理、禁言封禁、归档、处分列表、发现页、排行与时间窗口、社区内搜索、举报目标摘要、统计、动态按社区过滤）：会话/登录/注册/刷新/注销、资料、我的、社区成员与作品、推荐、作品详情/发布链路/UV/收藏/点赞/举报、评论（含点赞/编辑/举报）、第一印象与反馈、徽章、动态、媒体上传、导入草稿、审核举报/角色、`/dev/*`。

说明：

- `POST /media`、`POST /works/import` 是 `multipart/form-data`，上传函数接受 `uri` 字段（本地文件 URI）；mock 模式忽略 `uri`，仅记录元数据；
- `GET /media/{id}` 返回二进制图片，`fetchMedia` 只还原可访问 URL 供 `<Image>` 使用（App 暂未使用媒体选择器）；
- `/dev/*` 在真实后端默认关闭，需按后端 README 开启后 DevPanel 才可用。

## 6. 验证

- 单测：`__tests__/http.test.ts` 覆盖 baseURL 拼接、查询参数、`Bearer` token、错误体映射、测试连接、204；
- 端到端：连接本地 Rust 后端（`127.0.0.1:8080`），在 Android Release 包中切换「真实后端」，验证浏览、登录/注册、注销与请求头；
- 相关命令：`npm test`、`npm run typecheck`、`npm run lint`、`npm run docs:check`。

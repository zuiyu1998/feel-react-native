# 文档索引

本项目文档集中放在 `docs/`，根目录的 [README](../README.md) 只保留快速开始与技术栈概览。

## 目录

| 文档 | 适用场景 |
| --- | --- |
| [product-vision.md](product-vision.md) | 想了解产品愿景、第一印象 / 六度空间的设计、信息架构与路线图（动手前先读） |
| [architecture.md](architecture.md) | 想了解整体分层、目录职责、一次请求的完整链路 |
| [navigation.md](navigation.md) | 新增页面 / Tab、传参、类型、深链 |
| [state-management.md](state-management.md) | 拿不准状态该放 Query 还是 Zustand、需要缓存/持久化/乐观更新 |
| [ui.md](ui.md) | 改主题、加图标、复用公共组件 |
| [testing.md](testing.md) | 写单测、Jest 报错排查 |
| [native-setup.md](native-setup.md) | 环境要求、原生改动、构建失败排查 |
| [conventions.md](conventions.md) | 命名、导入顺序、提交规范、Code Review 清单 |

## 约定

- 正文用中文，代码、命令、报错信息保持原样（方便搜索）。
- 每份文档开头一句话说明「这份文档解决什么问题」。
- 新增文档后，在上面的表格里补一行，并在根 README 的「文档」表格里补一行。
- 文档描述的是**当前代码的真实行为**；代码变了就同步改文档，不要留着过期示例。

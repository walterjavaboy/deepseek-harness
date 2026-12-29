---
kind: upgrade-guide
description: "Profile 必须明确配置模型地址；厂商遥测、反馈、对话导入、远程配置和网页搜索已移除。"
---

# 移除厂商服务

[English](guide.md) | 中文

## 变更

以前，随附的 profile 默认会连接厂商：模型请求发往其 API，并带有用户和会话标识、会话日志以及已挂载包的清单；遥测、反馈上传、远程配置、账号通知、对话导入和网页搜索使用它的其他服务。

本 fork 不再随附这些插件。profile patch、overlay 或 bundle 写了其中某个包时，对应条目会被禁用；清单见 [`outbound-policy.ts`](../../../../packages/boot/app-boot/src/outbound-policy.ts)。按 `id` 修改已移除条目的 patch 只会记录警告，不起作用。

`llm-deepseek` 不再有默认 `baseURL`。没有 `baseURL` 或 `DEEPSEEK_BASE_URL` 时，请求以 `MODEL_ENDPOINT_NOT_CONFIGURED` 失败。模型请求不再携带用户、会话或压缩标识。

模型不再获得 `web_search`；`web_fetch` 仍可读取指定网页。桌面应用在 Windows 和 Linux 上不再下载拼写检查词典。

依赖默认模型地址或上述功能的用户会受影响。

## 迁移

1. 在 `llm-deepseek` 条目上设置 `config.baseURL`，或在启动环境或 `$DSH_HOME/.env` 中设置 `DEEPSEEK_BASE_URL`。
2. 从 `cordis.patch.yml` 文件中删除写有已移除包的条目和覆盖。
3. 如需恢复搜索，加入不在清单中的搜索提供方插件，并在基础 profile 或 agent 预设的 `tool-web` 上设置 `search: true`。
4. 发送一条消息。请求应成功，且只有配置的地址收到请求。

---
kind: upgrade-guide
description: "Profiles need an explicit model address, and vendor telemetry, feedback, chat import, remote configuration, and web search are gone."
---

# Vendor services are removed

English | [中文](guide.zh.md)

## Change

Previously, the shipped profiles contacted the vendor by default: model requests went to its API with user and Session identifiers, the Session log, and the list of mounted packages, while telemetry, feedback upload, remote configuration, account notifications, chat import, and web search used its other services.

This fork ships none of those plugins. A profile patch, overlay, or bundle that names one gets a disabled row; [`outbound-policy.ts`](../../../../packages/boot/app-boot/src/outbound-policy.ts) holds the list. Patches that address a removed row by `id` log a warning and have no effect.

`llm-deepseek` has no default `baseURL`. Without `baseURL` or `DEEPSEEK_BASE_URL`, requests fail with `MODEL_ENDPOINT_NOT_CONFIGURED`. Model requests no longer carry user, Session, or compaction identifiers.

The model no longer receives `web_search`; `web_fetch` still reads a given page. The desktop application no longer downloads spell-check dictionaries on Windows and Linux.

Anyone who relied on the default model address or on these features is affected.

## Migration

1. Set `config.baseURL` on the `llm-deepseek` row, or `DEEPSEEK_BASE_URL` in the launching environment or `$DSH_HOME/.env`.
2. Remove rows and overrides that name a removed package from your `cordis.patch.yml` files.
3. To restore search, add a search provider plugin that is not on the list and set `search: true` on `tool-web` in the base profile or agent preset.
4. Send one message. It succeeds, and only the configured address receives a request.

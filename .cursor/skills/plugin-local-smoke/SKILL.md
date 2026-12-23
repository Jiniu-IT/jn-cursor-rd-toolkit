---
name: plugin-local-smoke
description: 在本仓修改 jn-cursor-rd-toolkit 插件后，复制到本机 local 插件目录做安装与冒烟。在本地试装、发版前验证、检查 dgate MCP、hooks 或 Token 配置时使用。
---

# 插件本机冒烟

合并前由改动作者执行。Grok Build 会跳过指向仓库外的符号链接，必须复制。

## 安装

1. 按文件复制插件目录，包含隐藏目录 `.cursor-plugin`。

```powershell
$src = "D:\Projects\jn-cursor-rd-toolkit\plugins\jn-cursor-rd-toolkit"
$dst = "$env:USERPROFILE\.cursor\plugins\local\jn-cursor-rd-toolkit"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
Get-ChildItem -LiteralPath $src -Force -Recurse -File | ForEach-Object {
  $rel = $_.FullName.Substring($src.Length).TrimStart('\')
  $target = Join-Path $dst $rel
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
  Copy-Item -LiteralPath $_.FullName -Destination $target -Force
}
```

若仓库不在 `D:\Projects\jn-cursor-rd-toolkit`，把 `$src` 换成当前仓库的 `plugins\jn-cursor-rd-toolkit`。

2. 确认已允许本地插件导入。
3. 执行 `Developer: Reload Window`。
4. 打开 **Customize**，确认能看到本插件的 skills、hooks，以及 MCP `dgate` 与 `dgate-wms`。

仓库里的插件文件再次改过后，重新复制并重载。

## 冒烟

1. 新开会话时，即使主业务没有 Token，也不自动弹出配置窗口。
2. 本机没有 `%USERPROFILE%\.cursor\dgate\mcp.auth` 时，确认 `dgate` 仍已加载，再调用 `acl_whoami`。调用应被拒绝，回复中不能出现 Token。拒绝说明里应提示：不用该服务时到 **Customize** 关闭 `dgate`。
3. 配置窗口未弹出时，在插件安装目录执行 `node .\scripts\dgate\configure.js`。Token 只贴在该窗口。粘贴后窗口只显示 `*`，回车后提示已读到的字符数，不出现 Token 原文。
4. 配置后再次重载窗口。
5. 对 `dgate` 调用 `acl_whoami`、`acl_my_permissions`，确认身份是当前成员。
6. 对主业务非生产库执行一条 `SELECT`，确认能返回结果。
7. 请求对 `dgate` 执行 DDL。应被拒绝，并提示走 DMS 结构设计工单。
8. 本机没有 `%USERPROFILE%\.cursor\dgate\mcp-wms.auth` 时，确认 `dgate-wms` 仍已加载，再调用 `acl_whoami`。调用应被拒绝，回复中不能出现 Token。拒绝说明里应提示：不用该服务时到 **Customize** 关闭 `dgate-wms`。
9. 已配置 WMS Token 时，对 `dgate-wms` 调用 `acl_whoami`，确认身份是当前成员。
10. 在 **Customize** 关闭 `dgate-wms` 后，确认对话中不再出现该 MCP 工具。检查完再打开。

不要把 Token 写进聊天。不要为了冒烟对生产库执行 DML。

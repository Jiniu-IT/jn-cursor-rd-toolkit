# jn-cursor-rd-toolkit

团队专用 Grok Build 插件。下发跨产品线通用的 skills、hooks，以及用户级 Agent 数据网关 MCP。

## 目录结构

```text
jn-cursor-rd-toolkit/
├── .cursor-plugin/marketplace.json
├── .cursor/rules/plugin-release.mdc
├── .cursor/skills/plugin-local-smoke/SKILL.md
├── docs/plugin-and-mcp-boundary.md
├── docs/jn-plugin-setup.md
├── plugins/
│   └── jn-cursor-rd-toolkit/
│       ├── .cursor-plugin/plugin.json
│       ├── mcp.json
│       ├── skills/dgate-data-access/SKILL.md
│       ├── hooks/hooks.json
│       └── scripts/dgate/
└── README.md
```

团队市场从 GitHub 导入时，读取仓库根的 `.cursor-plugin/marketplace.json`，再按 `metadata.pluginRoot` 与每条 `source` 定位插件目录。

## Agent 数据网关

插件按业务下发两条 Agent 数据网关 MCP：

- 主业务域 `dgate`：本机代理连接 `https://dgate-mcp-cn-heyuan.aliyuncs.com/mcp/dgate`。代理读取 Token 文件，没有文件时再读用户环境变量 `DGATE_MCP_AUTH`。
- WMS `dgate-wms`：本机代理连接 `https://dgate-mcp-cn-hangzhou.aliyuncs.com/mcp/dgate`。代理读取 Token 文件，没有文件时再读用户环境变量 `DGATE_WMS_MCP_AUTH`。

每人使用自己的 Agent 和 AccessToken。主业务域 Token 与 WMS Token 分开保存，不能交叉使用。

`dgate` 与 `dgate-wms` 都是可选的。没有权限，或暂时不让 Agent 使用某侧服务时，打开侧边栏 **Customize**，关闭对应 MCP。关闭后，对话里不再出现该 MCP 的工具。以后要重新使用时，先在 **Customize** 打开该 MCP，再配置 Token。

未配置 Token 时，`dgate` 与 `dgate-wms` 仍会加载。Agent 调用尚未配置 Token 的 MCP 时，本域 hooks 会拒绝这次调用，并弹出本机配置窗口。按窗口步骤操作：

1. 联系管理员完成身份配置。主业务和 WMS 分开配置。
2. 管理员把对应 AccessToken 交给你之后，在配置窗口选择对应业务，粘贴 Token 并回车。粘贴后窗口显示 `*`，不显示 Token 原文。
3. 重载 Grok Build，再让 Agent 调用对应 MCP 的 `acl_whoami` 核对身份。

窗口没有弹出时，在插件安装目录执行：

```powershell
node .\scripts\dgate\configure.js
```

macOS 使用同一条 `node` 命令。Token 只贴在配置窗口，不要发到聊天。

本域 hooks 只处理 `dgate` 与 `dgate-wms` MCP：`SELECT` 放行，DDL 拒绝。非生产 DML 直接执行，生产 DML 交给网关审批。其他 MCP、CLI 和普通工具不受影响。主业务库走 `dgate`，WMS 库走 `dgate-wms`。

边界说明见 [插件与外部 MCP 协同边界](docs/plugin-and-mcp-boundary.md)。

## 成员初始化与修复

团队命令 `/jn-plugin-setup` 的正文维护在 [团队插件仓初始化与修复](docs/jn-plugin-setup.md)。管理员把该文「斜杠命令正文」发布为团队命令。插件尚未装上时，插件内 commands 不可用，所以这条命令放在团队命令里维护。

## 本地试装

1. 把 `plugins\jn-cursor-rd-toolkit` 复制到 `%USERPROFILE%\.cursor\plugins\local\jn-cursor-rd-toolkit`。不要用指向仓库目录的符号链接。
2. 确认已允许本地插件导入。Enterprise 默认可能关闭。
3. 执行 `Developer: Reload Window`。
4. 打开侧边栏 **Customize**，确认能看到本插件的 skills、hooks，以及 MCP `dgate` 与 `dgate-wms`。
5. 未配置对应 Token 时调用该 MCP 工具，确认被拒绝且回复中没有 Token。
6. 配置 Token 并重载后，调用对应 MCP 的 `acl_whoami`，确认返回当前成员身份。

完整冒烟步骤见 `.cursor/skills/plugin-local-smoke/SKILL.md`。

## 迭代与发版

1. 从 `main` 拉功能分支。
2. 修改插件后，复制到本机 local 目录并完成冒烟。
3. 递增 `plugin.json` 与 `marketplace.json` 的版本号。
4. 开 PR，另一人审查通过后合并。
5. 团队市场从 `main` 更新后，成员重载窗口。

本仓 agent 按 `.cursor/rules/plugin-release.mdc` 执行上述路径。

## 发布到团队市场

1. 推送到 GitHub。本仓库是公开仓库。
2. Dashboard → **Plugins** → **Team Marketplaces** → **Add Marketplace** → **Import from Repo**
3. 按需设 **Default Off / Default On / Required**，并可打开 **Auto Refresh**（需安装 Cursor GitHub App）

打开 Auto Refresh 时，在该仓库上安装 Cursor GitHub App。路径：Dashboard → **Integrations** → GitHub → **Connect** / **Manage Connections**，授予本仓库访问权限。

## 版本

当前版本见 `plugins/jn-cursor-rd-toolkit/.cursor-plugin/plugin.json` 与 `.cursor-plugin/marketplace.json`。对成员可见的变更同时递增这两处版本号。

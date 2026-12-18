# jn-cursor-rd-toolkit

团队专用 Cursor / Grok Build 研发工具集合插件（Cursor Plugin），同时归口维护研发工作台（Project）定位、Library 脚手架与客户端插件边界文档。用于打包并分发通用 **rules**、**skills**、**hooks**。

## 设计文档

- [研发工作台定位](docs/project-positioning.md)：Grok Build `Project` 按产品线组织、外部平台分工、任务与顺序约定。
- [插件与外部 MCP 协同边界](docs/plugin-and-mcp-boundary.md)：Project Library 脚手架、`jn-cursor-rd-toolkit` 插件与外部 `jiniu-rdops-mcp` 的职责边界。

## 目录结构

```text
jn-cursor-rd-toolkit/
├── .cursor-plugin/marketplace.json       # 团队市场清单（仓库根，必填）
├── plugins/
│   └── jn-cursor-rd-toolkit/
│       ├── .cursor-plugin/plugin.json    # 插件清单（必填）
│       ├── mcp.json                      # 河源 Agent 数据网关 MCP
│       ├── rules/                        # 规则（.mdc）
│       ├── skills/                       # 技能（每目录一份 SKILL.md）
│       ├── hooks/hooks.json              # Hooks 声明
│       └── scripts/                      # Hook 脚本与 dgate 本机配置
└── README.md
```

团队市场从 GitHub 导入时，Cursor 读取仓库根的 `.cursor-plugin/marketplace.json`，再按 `metadata.pluginRoot` 与每条 `source` 定位插件目录。要再加插件时，在 `plugins/` 下新建目录并在 `plugins` 数组里补一条。

## Agent 数据网关

插件下发河源 MCP：`https://dgate-mcp-cn-heyuan.aliyuncs.com/mcp/dgate`。Header 读取当前用户环境变量 `DGATE_MCP_AUTH`。每人使用自己的 Agent 和 AccessToken。

未配置 Token 时，本域 hooks 会弹出本机配置窗口。按窗口步骤操作：

1. 确认管理员已开通自己的 Agent。
2. 在河源控制台为自己的 Agent 创建 AccessToken。
3. 在配置窗口粘贴 Token 并回车。
4. 重载 Grok Build，再让 Agent 调用 `acl_whoami` 核对身份。

窗口没有弹出时，在插件目录执行：

```powershell
node .\scripts\dgate\configure.js
```

macOS 使用同一条 `node` 命令。Token 只贴在配置窗口，不要发到聊天。

本域 hooks 只处理 `dgate` MCP：`SELECT` 放行，DDL 拒绝。非生产 DML 直接执行，生产 DML 交给网关审批。其他 MCP、CLI 和普通工具不受影响。

## 本地试装

1. 把 `plugins\jn-cursor-rd-toolkit` 复制或链接到 `%USERPROFILE%\.cursor\plugins\local\jn-cursor-rd-toolkit`
2. 团队控制台确认已允许本地插件导入（Enterprise 默认可能关闭）
3. 执行 `Developer: Reload Window`
4. 打开侧边栏 **Customize**，确认能看到本插件的 rules / skills / hooks / MCP
5. 未配置 Token 时调用 dgate 工具，确认被拒绝且回复中没有 Token
6. 配置 Token 并重载后，调用 `acl_whoami`，确认返回当前成员身份

## 填入现有内容

| 本地已有 | 放到仓库 |
|----------|----------|
| `~/.cursor/rules` 或项目 `.cursor/rules` | `plugins/jn-cursor-rd-toolkit/rules/*.mdc` |
| `~/.cursor/skills/<name>/` | `plugins/jn-cursor-rd-toolkit/skills/<name>/SKILL.md` |
| 用户/项目 hooks | 合并进 `plugins/jn-cursor-rd-toolkit/hooks/hooks.json`，脚本放同级 `scripts/` |

示例文件（`team-rd-conventions`、`team-rd-checklist`、`session-start.ps1`）仅作结构占位，可直接改名或替换。

## 发布到团队市场

1. 推送到 GitHub（私有仓库即可）
2. Dashboard → **Plugins** → **Team Marketplaces** → **Add Marketplace** → **Import from Repo**
3. 按需设 **Default Off / Default On / Required**，并可打开 **Auto Refresh**（需安装 Cursor GitHub App）

私有仓库需要在该仓库上安装 Cursor GitHub App，否则市场读不到内容。路径：Dashboard → **Integrations** → GitHub → **Connect** / **Manage Connections**，授予本仓库访问权限。

## 版本

见 `plugins/jn-cursor-rd-toolkit/.cursor-plugin/plugin.json` 中的 `version`。内容有实质变更时递增版本号，便于团队对照更新。

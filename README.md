# jn-cursor-rd-toolkit

团队专用 Cursor 研发工具集合插件（Cursor Plugin）。用于打包并分发通用 **rules**、**skills**、**hooks**。

## 目录结构

```text
jn-cursor-rd-toolkit/
├── .cursor-plugin/marketplace.json       # 团队市场清单（仓库根，必填）
├── plugins/
│   └── jn-cursor-rd-toolkit/
│       ├── .cursor-plugin/plugin.json    # 插件清单（必填）
│       ├── rules/                        # 规则（.mdc）
│       ├── skills/                       # 技能（每目录一份 SKILL.md）
│       ├── hooks/hooks.json              # Hooks 声明
│       └── scripts/                      # Hook 脚本
└── README.md
```

团队市场从 GitHub 导入时，Cursor 读取仓库根的 `.cursor-plugin/marketplace.json`，再按 `metadata.pluginRoot` 与每条 `source` 定位插件目录。要再加插件时，在 `plugins/` 下新建目录并在 `plugins` 数组里补一条。

## 本地试装

1. 把 `plugins\jn-cursor-rd-toolkit` 复制或链接到 `%USERPROFILE%\.cursor\plugins\local\jn-cursor-rd-toolkit`
2. 团队控制台确认已允许本地插件导入（Enterprise 默认可能关闭）
3. 执行 `Developer: Reload Window`
4. 打开侧边栏 **Customize**，确认能看到本插件的 rules / skills / hooks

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

# 团队插件仓初始化与修复

本文给同事和管理员使用。目标是让本机完成团队插件 `jn-cursor-rd-toolkit` 的安装，并完成本人 Agent 数据网关 MCP 初始化。

覆盖两类情况：

- 首次接入：插件还没装上，或 MCP 还没配好。
- 事后修复：插件加载失败、Token 缺失或身份核对失败。

本仓库是公开仓库。Grok Build 下载插件时优先使用本机 Git。找不到 Git 时，会改从 GitHub 下载该提交的压缩包。Token 只贴在本机配置窗口，不要发到聊天。

## 现象

打开团队插件时，页面可能提示：

```text
加载插件时出错
由于找不到可用的 git，无法下载此插件。请从 https://git-scm.com/download/win 安装 Git for Windows，然后重启应用。
```

日志里对应的错误是：

```text
PluginGitNotFoundError: Couldn't download this plugin because no working git was found.
```

出现上述提示时，先完全退出 Grok Build 再打开，并检查插件是否已经装上。本仓库公开，压缩包可以匿名下载，插件仍可能装上。

插件仍未装上，并且 Windows 上 Grok Build 仍然找不到 Git 时，再按本文做 Git 路径修复。

插件已经装上时，还可能出现：

- 侧边栏 **Customize** 里看不到 `jn-cursor-rd-toolkit` 的 skills、hooks，或 MCP `dgate`、`dgate-wms`。
- 调用 `dgate` 或 `dgate-wms` 工具被拒绝，提示本机尚未配置对应 AccessToken。
- 已配置 Token，但对应 MCP 的 `acl_whoami` 失败，或返回的不是本人身份。

## 原因

Grok Build 在 Windows 上下载插件时，按下面顺序查找 `git.exe`：

1. `%ProgramW6432%\Git\cmd\git.exe`，通常是 `C:\Program Files\Git\cmd\git.exe`
2. `%ProgramFiles(x86)%\Git\cmd\git.exe`，通常是 `C:\Program Files (x86)\Git\cmd\git.exe`
3. `%ProgramFiles%\Git\cmd\git.exe`
4. `%LOCALAPPDATA%\Programs\Git\cmd\git.exe`
5. 在 PATH 里查找 `git.exe`

Git 如果装在非默认目录，例如 `D:\tools\Git`，并且只是加入了 PATH，终端可以正常使用 Git。插件安装仍可能判定找不到 Git。

找不到 Git 时，Grok Build 会对 GitHub 仓库按完整 commit 下载压缩包。本仓库公开，这一步可以匿名完成。

插件仍未装上时，Git 修复办法是：在当前用户目录下建立目录联接，让第 4 个固定路径指向已经安装好的 Git。这一步不需要管理员权限，也不会移动原来的 Git。

插件装上之后，MCP 由插件下发，经本机代理连接数据网关。每人使用自己的 Agent 和 AccessToken。插件不保存任何人的 Token。本机配置脚本和代理都需要 Node.js。`dgate` 与 `dgate-wms` 都是可选的。没有权限，或暂时不让 Agent 使用某侧服务时，打开侧边栏 **Customize**，关闭对应 MCP。关闭后，对话里不再出现该 MCP 的工具。以后要重新使用时，先在 **Customize** 打开该 MCP，再配置 Token。未配置 Token 时，MCP 仍会加载；调用该 MCP 时，本机代理会拒绝这次调用并弹出配置窗口。

## 适用条件

下面任一情况，按本文处理：

- 第一次安装团队插件 `jn-cursor-rd-toolkit`。
- Windows 上插件仍未装上，并且提示找不到可用的 git。
- 插件已装上，但 `dgate` 或 `dgate-wms` MCP 还不能用本人身份调用。

Git 路径修复只在同时满足下面几条时执行：

- 操作系统是 Windows。
- 本机已经安装 Git for Windows。
- 终端执行 `git --version` 能看到版本号。
- 完全退出 Grok Build 再打开后，插件仍未装上。
- Grok Build 仍然提示找不到可用的 git。

下面两种情况不要改 Git 路径：

- 本机确实没有安装 Git。先完全退出 Grok Build 再打开，检查插件是否已经装上。仍未装上时，再安装 Git for Windows。
- 当前系统是 macOS。Git 按 Grok Build 提示安装后重启应用。macOS 仍要做插件确认和 MCP 初始化。

## 手工处理

在出问题的电脑上打开终端，按顺序执行。Windows 用 Windows PowerShell。

先完全退出 Grok Build，包括托盘图标，再打开。打开侧边栏 **Customize**。插件已经装上时，跳到第 5 步。

### 1. 确认 Git 可用

Windows：

```powershell
where.exe git
git --version
```

macOS：

```bash
which git
git --version
```

应返回 `git.exe` 或 `git` 的完整路径，并输出版本号。失败则先安装 Git，安装时勾选加入 PATH，然后完全退出 Grok Build 再打开。

### 2. 仅 Windows：确认 Git 安装根目录

安装根目录是包含 `cmd\git.exe` 的那一层目录。

- `where.exe git` 返回 `...\Git\cmd\git.exe` 时，根目录是 `cmd` 的上一级。
- `where.exe git` 返回 `...\Git\bin\git.exe` 时，根目录是 `bin` 的上一级。

然后确认根目录下存在 `cmd\git.exe`。例如根目录是 `D:\tools\Git` 时：

```powershell
Test-Path -LiteralPath "D:\tools\Git\cmd\git.exe"
```

结果必须是 `True`。

### 3. 仅 Windows：检查 Grok Build 优先查找的位置

```powershell
@(
  "$env:ProgramW6432\Git\cmd\git.exe",
  "${env:ProgramFiles(x86)}\Git\cmd\git.exe",
  "$env:ProgramFiles\Git\cmd\git.exe",
  "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe"
) | ForEach-Object {
  "$((Test-Path -LiteralPath $_))  $_"
}
```

如果前三个路径里已经有一个是 `True`，不要再建联接。完全退出 Grok Build 后重开即可。

### 4. 仅 Windows：建立用户目录联接

仅当 `%LOCALAPPDATA%\Programs\Git` 还不存在时执行。把下面的目标路径换成第 2 步确认过的 Git 根目录。

```powershell
$gitRoot = "D:\tools\Git"
$link = Join-Path $env:LOCALAPPDATA "Programs\Git"

if (Test-Path -LiteralPath $link) {
  Get-Item -LiteralPath $link | Format-List FullName, LinkType, Target
  throw "目标路径已存在，停止。不要删除，不要覆盖。"
}

New-Item -ItemType Junction -Path $link -Target $gitRoot
& "$link\cmd\git.exe" --version
```

最后一行必须输出 Git 版本号。

不要把联接建到 `C:\Program Files\Git`。那会改系统目录，并且需要管理员权限。

如果这一步新建了联接，先完全退出 Grok Build，包括托盘图标，再打开。然后重新加载插件。插件装上之前，不要做后面的 MCP 配置。

### 5. 确认插件已装上

1. 打开侧边栏 **Customize**。
2. 确认能看到插件 `jn-cursor-rd-toolkit`。
3. 确认能看到该插件的 skills、hooks，以及 MCP `dgate` 与 `dgate-wms`。不用某侧服务时，可在这里关闭对应 MCP。

看不到时，先处理插件加载，再继续。

### 6. 确认 Node.js 可用

Windows：

```powershell
where.exe node
node --version
```

macOS：

```bash
which node
node --version
```

失败则停止 MCP 配置。先安装 Node.js LTS，再完全退出 Grok Build 后重开。

### 7. 检查本机是否已保存 Token

只检查文件是否存在、用户环境变量是否已设置。不要打开文件，不要打印变量值。

Windows：

```powershell
$auth = Join-Path $env:USERPROFILE ".cursor\dgate\mcp.auth"
$hasFile = (Test-Path -LiteralPath $auth) -and ((Get-Item -LiteralPath $auth).Length -gt 0)
$envVal = [Environment]::GetEnvironmentVariable("DGATE_MCP_AUTH", "User")
$hasEnv = -not [string]::IsNullOrWhiteSpace($envVal)
"mainAuthFile=$hasFile mainUserEnv=$hasEnv"
$wmsAuth = Join-Path $env:USERPROFILE ".cursor\dgate\mcp-wms.auth"
$hasWmsFile = (Test-Path -LiteralPath $wmsAuth) -and ((Get-Item -LiteralPath $wmsAuth).Length -gt 0)
$wmsEnvVal = [Environment]::GetEnvironmentVariable("DGATE_WMS_MCP_AUTH", "User")
$hasWmsEnv = -not [string]::IsNullOrWhiteSpace($wmsEnvVal)
"wmsAuthFile=$hasWmsFile wmsUserEnv=$hasWmsEnv"
```

macOS：

```bash
auth="$HOME/.cursor/dgate/mcp.auth"
if [ -s "$auth" ]; then echo "mainAuthFile=True"; else echo "mainAuthFile=False"; fi
if [ -n "$(launchctl getenv DGATE_MCP_AUTH)" ]; then echo "mainUserEnv=True"; else echo "mainUserEnv=False"; fi
wmsAuth="$HOME/.cursor/dgate/mcp-wms.auth"
if [ -s "$wmsAuth" ]; then echo "wmsAuthFile=True"; else echo "wmsAuthFile=False"; fi
if [ -n "$(launchctl getenv DGATE_WMS_MCP_AUTH)" ]; then echo "wmsUserEnv=True"; else echo "wmsUserEnv=False"; fi
```

### 8. 打开本机配置窗口

新开会话时不会自动弹出配置窗口。需要配置时，让 Agent 调用尚未配置 Token 的 MCP，或在插件安装目录手动打开。优先用已经装上的插件目录，不要用业务仓库里的源码目录。

常见位置：

- Windows 团队安装：`%USERPROFILE%\.cursor\plugins\cache\jiniu-it-jn-cursor-rd-toolkit\jn-cursor-rd-toolkit\<版本目录>`
- Windows 本地试装：`%USERPROFILE%\.cursor\plugins\local\jn-cursor-rd-toolkit`
- macOS 团队安装：`~/.cursor/plugins/cache/jiniu-it-jn-cursor-rd-toolkit/jn-cursor-rd-toolkit/<版本目录>`
- macOS 本地试装：`~/.cursor/plugins/local/jn-cursor-rd-toolkit`

Windows：

```powershell
node .\scripts\dgate\launch-configure.js --force
```

macOS：

```bash
node ./scripts/dgate/launch-configure.js --force
```

窗口没有弹出时，在同一目录执行：

Windows：

```powershell
node .\scripts\dgate\configure.js
```

macOS：

```bash
node ./scripts/dgate/configure.js
```

按窗口步骤操作：

1. 联系管理员完成身份配置。主业务和 WMS 分开配置。
2. 管理员把对应 AccessToken 交给你之后，粘贴到本窗口。Token 只留在本机，不要发到聊天。粘贴后屏幕只显示 `*`，不显示 Token 原文。Windows 窗口可用右键粘贴。主业务域 Token 不能用于 WMS。没有权限，或暂时不让 Agent 使用该服务时，打开侧边栏 **Customize**，关闭对应的 `dgate` 或 `dgate-wms`。
3. 看到“已配置”后，让 Agent 调用对应 MCP 核对身份。

### 9. 核对身份

配置完成后，让 Agent 对已配置的 MCP 依次调用 `acl_whoami`、`acl_my_permissions`。主业务走 `dgate`，WMS 走 `dgate-wms`。返回的身份必须是当前成员自己。

## 验证

Git 联接完成后，Windows 上这两条都应成功：

```powershell
& "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe" --version
Get-Item -LiteralPath "$env:LOCALAPPDATA\Programs\Git" | Format-List FullName, LinkType, Target
```

`LinkType` 应为 `Junction`，`Target` 应为原来的 Git 根目录。

插件和 MCP 完成后：

- **Customize** 能打开 `jn-cursor-rd-toolkit`。
- 需要使用的那一侧：Token 文件存在，对应用户环境变量已设置。不使用的那一侧可以未配置，并在 **Customize** 关闭对应 MCP。检查时不要打印 Token。
- 对应 MCP 的 `acl_whoami` 返回当前成员身份。

## 回退

Git 联接只删除联接本身，不要删除原来的 Git 安装目录。

先确认该路径是联接：

```powershell
Get-Item -LiteralPath "$env:LOCALAPPDATA\Programs\Git" | Format-List FullName, LinkType, Target
```

`LinkType` 为 `Junction` 时再删除：

```powershell
Remove-Item -LiteralPath "$env:LOCALAPPDATA\Programs\Git"
```

如果该路径是真实安装目录，不要执行删除。

Token 不要发到聊天，也不要写进仓库。需要更换 Token 时，重新打开配置窗口，选择覆盖。

## 管理员配置斜杠命令

做成团队命令，名称使用 `jn-plugin-setup`。同事在聊天里输入 `/jn-plugin-setup` 后，由助手按下一节正文执行。

这条命令必须放在团队命令里。插件尚未装上时，插件自带的 commands 不会出现。

如果团队里已经发布过 `/fix-cursor-git`，用本命令替换它。

保存命令时，只复制「斜杠命令正文」标题下面的全部内容，不要复制本文其他章节。

## 斜杠命令正文

---
name: jn-plugin-setup
description: 初始化或修复团队插件仓 jn-cursor-rd-toolkit，包括插件加载，以及 dgate 与 dgate-wms MCP 本机配置
---

# 初始化或修复团队插件仓

同事要安装、初始化或修复团队插件 `jn-cursor-rd-toolkit` 时，按本命令处理。包括：插件加载失败、插件已装上但 `dgate` 或 `dgate-wms` MCP 还不能用。

目标：让本机装上该插件，并完成本人 Agent 数据网关 MCP 初始化。不要改业务仓库，不要执行 git commit、push、checkout、restore、reset。不要向同事索要 Token 原文，不要让同事把 Token 贴到聊天。

按下面顺序执行：先处理 Git 与插件加载，再处理 MCP。本轮如果新建了 Git 联接，或插件还没装上，停在重启说明，不要在同一轮做 MCP 配置。

## 先说明原因

Grok Build 在 Windows 上下载插件时，会先找这些固定位置里的 `Git\cmd\git.exe`：

1. `%ProgramW6432%\Git\cmd\git.exe`
2. `%ProgramFiles(x86)%\Git\cmd\git.exe`
3. `%ProgramFiles%\Git\cmd\git.exe`
4. `%LOCALAPPDATA%\Programs\Git\cmd\git.exe`

然后才在 PATH 里找 `git.exe`。终端里执行 `git --version` 成功，只说明终端能找到 Git。插件安装仍可能报找不到 git。常见原因是 Git 装在了非默认目录。

本仓库是公开仓库。找不到 Git 时，Grok Build 会改从 GitHub 下载该提交的压缩包。先完全退出再打开，检查插件是否已经装上。插件仍未装上时，再做 Windows Git 路径修复。

插件装上之后，MCP 由插件下发，经本机代理连接数据网关。每人使用自己的 Agent 和 AccessToken。Token 只保存在本机，不进仓库，不进聊天。`dgate` 与 `dgate-wms` 都是可选的。同事没有权限，或暂时不让 Agent 使用某侧服务时，请同事打开侧边栏 **Customize**，关闭对应 MCP。未配置 Token 时，MCP 仍会加载；调用该 MCP 时，本机代理会拒绝这次调用并弹出配置窗口。

## 执行步骤

### A. 确认系统和当前状态

1. 确认当前系统是 Windows 还是 macOS。其他系统停止，并说明本命令只处理 Windows 和 macOS。

2. 询问或检查当前卡在哪一步：插件加载失败、插件已装上但 MCP 不可用、还是首次接入。同事没有说明时，按首次接入处理，三段都检查。

### B. Windows Git 路径

macOS 跳过本节，进入 C。

插件已经装上时，跳过本节，进入 C。

3. 用 Windows PowerShell 检查 Git 是否真的可用：

```powershell
where.exe git
git --version
```

4. 如果 `where.exe git` 找不到，并且 `git --version` 也失败：先告诉同事完全退出 Grok Build，包括托盘里的进程，再打开，然后检查插件是否已经装上。装上则进入 C。仍未装上时，告诉同事从 https://git-scm.com/download/win 安装 Git for Windows，安装时勾选加入 PATH，然后完全退出再打开。不要继续做路径联接。

5. 如果 Git 可用，记录 `where.exe git` 返回的第一个 `git.exe` 路径。算出 Git 安装根目录：
   - 路径以 `\cmd\git.exe` 结尾时，根目录是 `cmd` 的上一级。
   - 路径以 `\bin\git.exe` 结尾时，根目录是 `bin` 的上一级。
   - 其他路径则停止 Git 修复，把实际路径告诉同事，不要猜测。

6. 确认根目录下存在 `cmd\git.exe`。不存在就停止 Git 修复，并报告根目录。

7. 检查 Grok Build 会先查找的四个固定路径，记录哪些已经存在 `cmd\git.exe`。

8. 如果第 1 到第 3 个 Program Files 路径里已经有 `cmd\git.exe`，不要改 Git 路径。

9. 如果只有 PATH 能找到 Git，或者只有非默认目录里有 Git，检查 `%LOCALAPPDATA%\Programs\Git`：
   - 该路径不存在：创建目录联接，不需要管理员权限。

```powershell
New-Item -ItemType Junction -Path "$env:LOCALAPPDATA\Programs\Git" -Target "<第 5 步得到的 Git 根目录>"
```

   - 该路径已存在，并且是指向同一 Git 根目录的联接：不要重建。
   - 该路径已存在，并且其中已有可用的 `cmd\git.exe`：不要改动。
   - 该路径已存在，但不是上述两种情况：停止，报告该路径的类型和内容。不要删除，不要覆盖。

10. 联接完成后立刻验证：

```powershell
& "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe" --version
```

   必须输出 Git 版本号。失败就停止，并报告错误。不要改用删除目录的方式重试。

11. 不要把联接建到 `C:\Program Files\Git`。那一步需要管理员权限，而且会改系统目录。

12. 如果本轮新建了联接，或者插件仍未装上：告诉同事完全退出 Grok Build，包括托盘里的进程，再打开，然后重新加载插件。只关窗口不够。本轮到此结束，不要继续做 MCP 配置。请同事在插件装上后再次执行 `/jn-plugin-setup`。

### C. 确认插件已装上

13. 检查本机是否已有插件文件。Windows 按下面查找，macOS 把路径换成 `~/.cursor/plugins/...`：

```powershell
$candidates = @()
$local = Join-Path $env:USERPROFILE ".cursor\plugins\local\jn-cursor-rd-toolkit"
if (Test-Path -LiteralPath (Join-Path $local "scripts\dgate\configure.js")) {
  $candidates += $local
}
$cacheRoot = Join-Path $env:USERPROFILE ".cursor\plugins\cache\jiniu-it-jn-cursor-rd-toolkit\jn-cursor-rd-toolkit"
if (Test-Path -LiteralPath $cacheRoot) {
  Get-ChildItem -LiteralPath $cacheRoot -Directory | ForEach-Object {
    $cfg = Join-Path $_.FullName "scripts\dgate\configure.js"
    if (Test-Path -LiteralPath $cfg) { $candidates += $_.FullName }
  }
}
$candidates
```

14. 同时检查当前会话是否已加载 MCP `dgate` 与 `dgate-wms`。工具命名空间一般是 `plugin-jn-cursor-rd-toolkit-dgate` 和 `plugin-jn-cursor-rd-toolkit-dgate-wms`。同事已在 **Customize** 关闭某侧 MCP 时，该侧工具可以不出现。

15. 如果找不到 `configure.js`，并且 MCP 也未加载：停止。告诉同事打开 **Customize**，确认团队市场里的 `jn-cursor-rd-toolkit` 已安装。Windows 上如果仍提示找不到 git，回到 B。装上后完全退出再打开，然后再次执行 `/jn-plugin-setup`。

16. 如果找到多个插件目录：同事明确说在做本地试装时用 `local` 目录；否则用 `cache` 目录。不要用业务仓库里的源码目录去启动配置窗口。

### D. MCP 初始化

17. 检查 Node.js 是否可用。Windows 用 `where.exe node` 和 `node --version`。macOS 用 `which node` 和 `node --version`。失败则停止。告诉同事先安装 Node.js LTS，再完全退出 Grok Build 后重开，然后再次执行本命令。

18. 检查本机 Token 是否已保存。只报告文件是否存在、用户环境变量是否已设置。不要读取文件内容，不要打印 `DGATE_MCP_AUTH` 或 `DGATE_WMS_MCP_AUTH` 的值，不要把 Token 写进回复。

Windows：

```powershell
$auth = Join-Path $env:USERPROFILE ".cursor\dgate\mcp.auth"
$hasFile = (Test-Path -LiteralPath $auth) -and ((Get-Item -LiteralPath $auth).Length -gt 0)
$envVal = [Environment]::GetEnvironmentVariable("DGATE_MCP_AUTH", "User")
$hasEnv = -not [string]::IsNullOrWhiteSpace($envVal)
"mainAuthFile=$hasFile mainUserEnv=$hasEnv"
$wmsAuth = Join-Path $env:USERPROFILE ".cursor\dgate\mcp-wms.auth"
$hasWmsFile = (Test-Path -LiteralPath $wmsAuth) -and ((Get-Item -LiteralPath $wmsAuth).Length -gt 0)
$wmsEnvVal = [Environment]::GetEnvironmentVariable("DGATE_WMS_MCP_AUTH", "User")
$hasWmsEnv = -not [string]::IsNullOrWhiteSpace($wmsEnvVal)
"wmsAuthFile=$hasWmsFile wmsUserEnv=$hasWmsEnv"
```

macOS：

```bash
auth="$HOME/.cursor/dgate/mcp.auth"
if [ -s "$auth" ]; then echo "mainAuthFile=True"; else echo "mainAuthFile=False"; fi
if [ -n "$(launchctl getenv DGATE_MCP_AUTH)" ]; then echo "mainUserEnv=True"; else echo "mainUserEnv=False"; fi
wmsAuth="$HOME/.cursor/dgate/mcp-wms.auth"
if [ -s "$wmsAuth" ]; then echo "wmsAuthFile=True"; else echo "wmsAuthFile=False"; fi
if [ -n "$(launchctl getenv DGATE_WMS_MCP_AUTH)" ]; then echo "wmsUserEnv=True"; else echo "wmsUserEnv=False"; fi
```

19. 如果主业务 Token 文件和用户环境变量都已就绪，并且 MCP 已加载：对 `dgate` 调用 `acl_whoami`、`acl_my_permissions`。身份是当前成员自己时，主业务初始化完成。同事需要访问 WMS 时，再对 `dgate-wms` 做同样核对。同事不使用某侧服务时，该侧 Token 未配置可以写明，并确认是否已在 **Customize** 关闭对应 MCP。不要为了初始化对生产库执行 DML，也不要执行 DDL。

20. 如果对应 Token 缺失、用户环境变量缺失、或 `acl_whoami` 失败：在第 16 步选定的插件目录启动本机配置窗口。

Windows：

```powershell
node .\scripts\dgate\launch-configure.js --force
```

macOS：

```bash
node ./scripts/dgate/launch-configure.js --force
```

   工作目录必须是该插件目录。不要在聊天里运行 `configure.js` 并等待粘贴。该脚本拒绝非终端输入。

21. 窗口没有弹出时，告诉同事在该插件目录打开本机终端，执行：

Windows：

```powershell
node .\scripts\dgate\configure.js
```

macOS：

```bash
node ./scripts/dgate/configure.js
```

22. 指导同事按窗口步骤操作，不要改写这些约束：
   - 联系管理员完成身份配置。主业务和 WMS 分开配置。
   - 管理员把对应 AccessToken 交给同事之后，在本机配置窗口选择对应业务，粘贴 Token 并回车。粘贴后窗口只显示 `*`，不显示 Token 原文。不要把 Token 发给 Agent，也不要贴到聊天。主业务域 Token 不能用于 `dgate-wms`。
   - 同事没有权限，或暂时不让 Agent 使用某侧服务时，打开侧边栏 **Customize**，关闭对应的 `dgate` 或 `dgate-wms`。
   - 看到“已配置”后，再次执行 `/jn-plugin-setup`，或让 Agent 对对应 MCP 调用 `acl_whoami`、`acl_my_permissions`，确认身份是自己。

23. 如果同事说管理员还没完成身份配置：停止 MCP 配置。告诉同事联系账号管理员。管理员需要做的事：
   - 主业务在河源地域把成员加入网关；WMS 在杭州地域把成员加入网关。
   - 在对应地域的用户管理中为该成员代建 Agent，所属人必须是该成员，模式 HUMAN_BOUND。
   - 在对应地域为该成员的 Agent 创建 AccessToken，并把 Token 交给该成员本人。
   - 按任务授予最小数据权限。管理员角色本身不授予 SQL 权限。
   - 在对应地域控制台配置并发布 SQL 审批模板，指定审批人。
   - 在对应地域控制台配置安全策略并绑定到目标数据源：SELECT 设为 ALLOW；生产数据源的 DML 设为 APPROVE 并绑定审批模板；非生产数据源的 DML 设为 ALLOW；DDL 设为 DENY。

## 回复同事时必须写清

- 当前系统。
- Git 实际安装路径，以及 `git --version` 的结果。macOS 写终端里的 Git 结果即可。
- Windows 上 Grok Build 优先查找的四个路径里，哪些原来就有 Git。
- 是否新建了联接，联接路径和指向的根目录。
- 插件目录是否找到，用的是 `cache` 还是 `local`。
- MCP 是否已加载。
- Node.js 是否可用。
- 主业务与 WMS 的 Token 文件和用户环境变量是否已就绪。只写已就绪或未就绪，不要写 Token 内容。同事不访问某侧服务时，对应 Token 未配置可以写明，并写明是否已在 **Customize** 关闭对应 MCP。
- 是否已对对应 MCP 调用 `acl_whoami`，返回的是否为当前成员身份。
- 本轮是否要求完全退出 Grok Build 再打开。只关窗口不够。
- 如需撤销 Git 联接，只删除联接本身，不会删除原来的 Git 安装目录：

```powershell
Remove-Item -LiteralPath "$env:LOCALAPPDATA\Programs\Git"
```

执行 `Remove-Item` 前，先确认该路径是联接。如果它是真实安装目录，不要删除。

## 处理时不要做的事

- 不要因为终端里已经能运行 git，就判断 Grok Build 一定能找到 Git。
- 不要删除或覆盖已经存在的 `%LOCALAPPDATA%\Programs\Git`。
- 不要为了修复去改业务仓库，也不要执行 git checkout、restore、reset。
- 不要把 Token、密码写进这份文档、命令输出或聊天记录。
- 不要让同事把 Token 贴到聊天。
- 不要在插件尚未装上时启动 MCP 配置。
- 不要为了初始化对生产库执行 DML，也不要通过 dgate 执行 DDL。

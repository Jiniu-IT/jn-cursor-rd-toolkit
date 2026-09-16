# 插件会话开始占位脚本。
# 正式环境请替换为真实逻辑；stdout 需符合 Cursor hooks 协议。
# 当前仅打印一条提示，便于本地验证 hooks 是否被加载。

$ErrorActionPreference = "Stop"
Write-Output "[jn-cursor-rd-toolkit] sessionStart placeholder"

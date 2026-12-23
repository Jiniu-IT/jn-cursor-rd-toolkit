"use strict";

const SETUP_PROMPT = [
  "本机尚未配置主业务域 Agent 数据网关 AccessToken。当前 dgate MCP 调用已被拒绝。",
  "请按下面步骤指导用户完成开通和本机配置。不要改写步骤，不要向用户索要 Token 原文，不要让用户把 Token 贴到聊天。",
  "没有权限，或暂时不让 Agent 使用该服务时，请用户打开侧边栏 Customize，关闭 dgate。关闭后，对话里不再出现该 MCP 的工具。以后要重新使用时，先在 Customize 打开 dgate，再运行配置命令粘贴 Token。",
  "",
  "管理员：",
  "1. 在河源地域把成员加入网关。",
  "2. 在用户管理中为该成员代建 Agent，所属人必须是该成员，模式 HUMAN_BOUND。",
  "3. 按任务授予最小数据权限。管理员角色本身不授予 SQL 权限。",
  "4. 在河源控制台配置并发布 SQL 审批模板，指定审批人。",
  "5. 在河源控制台配置安全策略并绑定到目标数据源：SELECT 设为 ALLOW；生产数据源的 DML 设为 APPROVE 并绑定审批模板；非生产数据源的 DML 设为 ALLOW；DDL 设为 DENY。",
  "",
  "成员：",
  "1. 联系管理员完成 Agent 开通和 AccessToken。",
  "2. 管理员提供 Token 后，在弹出的本机配置窗口粘贴并回车。粘贴后窗口显示 *，不显示 Token 原文。不要把 Token 发给 Agent，也不要贴到聊天。",
  "3. 按窗口提示重载 Grok Build。",
  "4. 依次调用 dgate 的 acl_whoami、acl_my_permissions，确认身份是自己。",
  "",
  "窗口没有弹出时，请用户在插件安装目录执行：node scripts/dgate/configure.js",
  "Windows 与 macOS 使用同一条命令。",
].join("\n");

const SETUP_PROMPT_WMS = [
  "本机尚未配置 WMS Agent 数据网关 AccessToken。当前 dgate-wms MCP 调用已被拒绝。",
  "请按下面步骤指导用户完成开通和本机配置。不要改写步骤，不要向用户索要 Token 原文，不要让用户把 Token 贴到聊天。",
  "没有权限，或暂时不让 Agent 使用该服务时，请用户打开侧边栏 Customize，关闭 dgate-wms。关闭后，对话里不再出现该 MCP 的工具。以后要重新使用时，先在 Customize 打开 dgate-wms，再运行配置命令粘贴 Token。",
  "",
  "管理员：",
  "1. 在杭州地域把需要访问 WMS 的成员加入网关。",
  "2. 在用户管理中为该成员代建 Agent，所属人必须是该成员，模式 HUMAN_BOUND。",
  "3. 按任务授予最小数据权限。管理员角色本身不授予 SQL 权限。",
  "4. 在杭州控制台配置并发布 SQL 审批模板，指定审批人。",
  "5. 在杭州控制台配置安全策略并绑定到目标数据源：SELECT 设为 ALLOW；生产数据源的 DML 设为 APPROVE 并绑定审批模板；非生产数据源的 DML 设为 ALLOW；DDL 设为 DENY。",
  "",
  "成员：",
  "1. 联系管理员完成杭州 Agent 开通和 WMS AccessToken。主业务域 Token 不能用于 dgate-wms。",
  "2. 管理员提供 Token 后，在弹出的本机配置窗口粘贴并回车。粘贴后窗口显示 *，不显示 Token 原文。不要把 Token 发给 Agent，也不要贴到聊天。",
  "3. 按窗口提示重载 Grok Build。",
  "4. 依次调用 dgate-wms 的 acl_whoami、acl_my_permissions，确认身份是自己。",
  "",
  "窗口没有弹出时，请用户在插件安装目录执行：node scripts/dgate/configure.js",
  "Windows 与 macOS 使用同一条命令。",
].join("\n");

function getSetupPrompt(target) {
  return String(target || "") === "wms" ? SETUP_PROMPT_WMS : SETUP_PROMPT;
}

module.exports = {
  SETUP_PROMPT,
  SETUP_PROMPT_WMS,
  getSetupPrompt,
};

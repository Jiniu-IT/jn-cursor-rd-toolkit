"use strict";

const SETUP_PROMPT = [
  "本机尚未配置 Agent 数据网关 AccessToken。当前 dgate MCP 调用已被拒绝。",
  "请按下面步骤指导用户完成开通和本机配置。不要改写步骤，不要向用户索要 Token 原文，不要让用户把 Token 贴到聊天。",
  "",
  "管理员：",
  "1. 在河源地域把成员加入网关。",
  "2. 在用户管理中为该成员代建 Agent，所属人必须是该成员，模式 HUMAN_BOUND。",
  "3. 按任务授予最小数据权限。管理员角色本身不授予 SQL 权限。",
  "4. 在河源控制台配置并发布 SQL 审批模板，指定审批人。",
  "5. 在河源控制台配置安全策略并绑定到目标数据源：SELECT 设为 ALLOW；生产数据源的 DML 设为 APPROVE 并绑定审批模板；非生产数据源的 DML 设为 ALLOW；DDL 设为 DENY。",
  "",
  "成员：",
  "1. 确认管理员已开通自己的 Agent。不要在快速接入里新建 Agent。",
  "2. 登录控制台，在已有 Agent 上创建 AccessToken，当场保存。",
  "3. 在弹出的本机配置窗口粘贴 Token 并回车。不要把 Token 发给 Agent，也不要贴到聊天。",
  "4. 按窗口提示重载 Grok Build。",
  "5. 依次调用 acl_whoami、acl_my_permissions，确认身份是自己。",
  "",
  "窗口没有弹出时，请用户在插件安装目录执行：node scripts/dgate/configure.js",
  "Windows 与 macOS 使用同一条命令。",
].join("\n");

module.exports = {
  SETUP_PROMPT,
};

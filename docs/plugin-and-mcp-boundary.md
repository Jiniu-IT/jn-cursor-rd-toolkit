# 插件与外部 MCP 协同边界

本文说明团队插件 `jn-cursor-rd-toolkit` 与外部系统的职责边界。

## 1. 分工

1. **团队插件（`jn-cursor-rd-toolkit`）**
   - 经 Customize / Team Marketplace 安装，供智能体使用。
   - 放跨产品线通用的 skills、hooks，以及用户级 Agent 数据网关 MCP 接入。
   - 不放具体产品线业务规范。

2. **外部系统连接（MCP）**
   - 自建研发运维域只对接 `jiniu-rdops-mcp`。需求、测试、运维平台 `jiniu-ops`、交付平台 `jiniu-irs` 由该服务编排。
   - DMS 库表排查走官方 Agent 数据网关 MCP，按当前成员自己的 Agent 身份和 AccessToken 访问。该 MCP 由本插件下发 Endpoint，不经过 `jiniu-rdops-mcp` 转发。
   - 实际业务执行、权限校验与审批落在对方平台。

## 2. 固定约束

- **单一研发运维 MCP 端点**：研发与运维域统一连接 `jiniu-rdops-mcp`，由 `jiniu-sso` 完成 OAuth 2.1 + PKCE 认证与 MCP 准入。
- **职责不越界**：
  - 发布动作委派给 `jiniu-irs`。
  - 运维、监控与真实排障在运维平台 `jiniu-ops` 完成。
  - 经 `jiniu-rdops-mcp` 发起的运行态变更请求仅在 `jiniu-ops` 生成参数冻结的待批变更单，由授权人员在 `jiniu-ops` 平台审批执行。
- **Agent 数据网关个人权限通道**：
  - 主业务域 MCP 为 `dgate`，Endpoint 为 `https://dgate-mcp-cn-heyuan.aliyuncs.com/mcp/dgate`。本机代理读取 Token 文件，没有文件时再读用户环境变量 `DGATE_MCP_AUTH`。
  - WMS MCP 为 `dgate-wms`，Endpoint 为 `https://dgate-mcp-cn-hangzhou.aliyuncs.com/mcp/dgate`。本机代理读取 Token 文件，没有文件时再读用户环境变量 `DGATE_WMS_MCP_AUTH`。
  - 插件不保存任何人的 Token。两套 Token 分开保存，不能交叉使用。
  - `dgate` 与 `dgate-wms` 都是可选的。成员不用某侧服务时，在 **Customize** 关闭对应 MCP。
  - 成员在本机配置窗口粘贴自己的 AccessToken。粘贴后窗口显示 `*`，不显示 Token 原文。未配置 Token 时，MCP 仍会加载。本机代理和 hooks 拦截本域 MCP：Agent 调用尚未配置 Token 的 MCP 时拒绝、返回开通引导并弹出配置窗口；`SELECT` 放行；DDL 拒绝并提示走 DMS 结构设计工单。非生产 DML 由网关直接执行，生产 DML 交给网关安全策略审批。
  - 库表结构变更走 DMS 结构设计工单。`jiniu-ops` 不承接库表变更。

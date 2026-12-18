# 插件与外部 MCP 协同边界

本文归档客户端研发工具链（本仓 `jn-cursor-rd-toolkit`）与服务端研发运维平台之间的职责边界。研发工作台（Grok Build `Project`）的用法见 [研发工作台定位](project-positioning.md)。服务端平台设计见 `D:\Projects\jiniu-ops\docs\baseline\系统架构.md` 与 `D:\Projects\jiniu-architecture\AI研发运维体系架构.md`。

## 1. 客户端三类资产分工

1. **研发工作台脚手架（Project Library）**
   - 承载单条产品线或业务线 `Project` 的协作约定（根级 `preferences.md` 及链接的流程说明）。
   - 新建产品线 `Project` 时手工复制一份至该 `Project` 的 Library，不做启动时自动注入。

2. **团队插件（`jn-cursor-rd-toolkit`）**
   - 经 Customize / Team Marketplace 安装，仅供智能体使用。
   - 放跨产品线通用的 `rules`、`skills`、`hooks`，以及用户级 Agent 数据网关 MCP 接入。
   - 不放具体产品线业务规范，不再额外套一层智能体调度框架，不引入 Comet。

3. **外部系统连接（MCP）**
   - 自建研发运维域只对接 `jiniu-rdops-mcp`（需求、测试、运维平台 `jiniu-ops`、交付平台 `jiniu-irs` 由该服务编排）。
   - DMS 库表排查走官方 Agent 数据网关 MCP，按当前成员自己的 Agent 身份和 AccessToken 访问。该 MCP 由本插件下发 Endpoint，不经过 `jiniu-rdops-mcp` 转发。
   - `Project` 内只负责读取上下文或发起委派动作，实际业务执行、权限校验与审批均落在对方平台。

## 2. 对接服务端研发运维体系的固定约束

- **单一研发运维 MCP 端点**：研发工作台对接研发与运维域时，统一连接服务端唯一的 `jiniu-rdops-mcp`（由 `jiniu-sso` 统一完成 OAuth 2.1 + PKCE 认证与 MCP 黑白名单准入），不按后端系统配置多套 MCP。
- **职责不越界**：
  - 发布动作委派给 `jiniu-irs`，`Project` 只记录发布结果。
  - 运维、监控与真实排障在运维平台 `jiniu-ops` 完成，不在 `Project` 内开展；监控或主动排查发现的问题先回流至需求管理台（技改）或测试平台（故障修复），再由研发拉回 `Project` 创建开发任务。
  - 经 `jiniu-rdops-mcp` 发起的运行态变更请求仅在 `jiniu-ops` 生成参数冻结的待批变更单，由授权人员在 `jiniu-ops` 平台审批执行。
- **Agent 数据网关个人权限通道**：
  - 河源 Endpoint 为 `https://dgate-mcp-cn-heyuan.aliyuncs.com/mcp/dgate`。Header 使用当前用户环境变量 `DGATE_MCP_AUTH`，插件不保存任何人的 Token。
  - 成员在本机配置窗口粘贴自己的 AccessToken。hooks 只拦截本域 MCP：未配置 Token 时拒绝并返回开通引导；`SELECT` 放行；DDL 拒绝并提示走 DMS 结构设计工单。非生产 DML 由网关直接执行，生产 DML 交给网关安全策略审批。
  - 库表结构变更走 DMS 结构设计工单。`jiniu-ops` 不承接库表变更。

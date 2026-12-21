---
name: dgate-data-access
description: 在 Agent 数据网关 MCP 已配置 AccessToken 后，按个人权限查询或提交数据变更时使用。主业务走 dgate，WMS 走 dgate-wms。约束 SELECT、非生产直接执行、生产 DML 审批、DDL 禁止和 Token 处理。
---

# Agent 数据网关数据访问

Token 已配置、本域 MCP 可以调用之后，按下面步骤执行。

## 选择 MCP

1. 主业务库使用 `dgate`。
2. WMS 库使用 `dgate-wms`。
3. 先按业务选择 MCP，再调用该 MCP 的工具。不要把一个业务的查询发到另一个 MCP。

## 查询

1. 调用所选 MCP 的 `acl_whoami`、`acl_my_permissions`，核对身份和权限。
2. 先核对对象，再执行 `SELECT`。`SELECT` 直接查询，不走审批。
3. 遇到 `NEEDS_CONFIRMATION` 先给人看 SQL，得到明确同意后再带 `confirm` 重试。`confirm` 不能代替审批。

## 数据变更

1. 执行 DML 前核对写权限、目标环境、目标记录和预期影响。
2. 非生产环境的 DML 由网关直接执行。执行后核对实际影响。
3. 生产环境的 DML 若返回审批或工作流信息，保存标识并等待网关审批。批准后核对原 SQL 是否执行。
4. 超时后先查记录，再决定是否重提。

## 禁止事项

1. 禁止通过本域 MCP 执行 DDL。结构变更走 DMS 结构设计工单。
2. 禁止把 Token 写入聊天、日志、仓库。
3. 禁止把本域查询转到其他 MCP 或 CLI。

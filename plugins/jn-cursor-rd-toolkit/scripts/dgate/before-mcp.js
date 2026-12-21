"use strict";

const { isConfigured } = require("./auth-store");
const { launchConfigure } = require("./launch-configure");
const { getSetupPrompt } = require("./setup-prompt");
const { classifySql, hasDdl } = require("./sql-kind");
const { readStdin, parseJson, writeJson, parseToolInput, resolveDgateTarget } = require("./hook-io");

const DDL_MESSAGE = "禁止通过 Agent 数据网关执行 DDL。库表结构变更需要走 DMS 结构设计工单。";
const CONFIRM_MESSAGE = "该 SQL 需要人工审查。请先展示 SQL 与原因，得到用户明确同意后再带 confirm 重试。confirm 不能代替审批。";
const GATEWAY_CALL_MESSAGE = "gateway_call 可能触发管控写操作。请先展示 Action 与参数，得到用户明确同意后再继续。";

function allow() {
  writeJson({ permission: "allow" });
}

function deny(message) {
  writeJson({
    permission: "deny",
    user_message: message,
    agent_message: message,
  });
}

function ask(message) {
  writeJson({
    permission: "ask",
    user_message: message,
    agent_message: message,
  });
}

function normalizeToolName(raw) {
  let name = String(raw || "").trim();
  const colon = name.lastIndexOf(":");
  if (colon >= 0) {
    name = name.slice(colon + 1);
  }
  return name;
}

async function main() {
  let input = {};
  try {
    input = parseJson(await readStdin());
  } catch (_err) {
    writeJson({
      permission: "deny",
      user_message: "无法解析本域 MCP 调用。",
      agent_message: "无法解析本域 MCP 调用。",
    });
    return;
  }

  const target = resolveDgateTarget(input);
  if (!target) {
    allow();
    return;
  }

  if (!isConfigured(target)) {
    launchConfigure({ sessionId: input.session_id || "", force: true, target });
    deny(getSetupPrompt(target));
    return;
  }

  const toolName = normalizeToolName(input.tool_name);
  const toolInput = parseToolInput(input.tool_input);

  if (toolName === "exec_sql") {
    const statement = String(toolInput.statement || "");
    if (hasDdl(statement) || classifySql(statement) === "ddl") {
      deny(DDL_MESSAGE);
      return;
    }
    if (toolInput.confirm) {
      ask(CONFIRM_MESSAGE);
      return;
    }
    if (classifySql(statement) === "select") {
      allow();
      return;
    }
    allow();
    return;
  }

  if (toolName === "gateway_call") {
    ask(GATEWAY_CALL_MESSAGE);
    return;
  }

  allow();
}

main().catch(() => {
  writeJson({
    permission: "deny",
    user_message: "本域 MCP 护栏执行失败。",
    agent_message: "本域 MCP 护栏执行失败。",
  });
});

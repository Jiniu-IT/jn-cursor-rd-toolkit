"use strict";

const { readStdin, parseJson, writeJson, isDgateCall } = require("./hook-io");

function collectText(value, bucket) {
  if (value == null) {
    return;
  }
  if (typeof value === "string") {
    bucket.push(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectText(item, bucket));
    return;
  }
  if (typeof value === "object") {
    Object.keys(value).forEach((key) => {
      bucket.push(key);
      collectText(value[key], bucket);
    });
  }
}

function resultText(input) {
  const bucket = [];
  collectText(input.result, bucket);
  collectText(input.tool_output, bucket);
  collectText(input.output, bucket);
  collectText(input.error, bucket);
  return bucket.join("\n");
}

function hasWorkflow(text) {
  return /workflow[_-]?id|审批|APPROVE|工作流/i.test(text);
}

async function main() {
  let input = {};
  try {
    input = parseJson(await readStdin());
  } catch (_err) {
    writeJson({});
    return;
  }

  if (!isDgateCall(input)) {
    writeJson({});
    return;
  }

  const text = resultText(input);
  const notes = [];
  if (/NEEDS_CONFIRMATION|ADMISSION_ASK_CONFIRM/i.test(text)) {
    notes.push("先展示 SQL 与原因，得到用户明确同意后再带 confirm 重试。confirm 不能代替审批。不要自动填写 confirm。");
  }
  if (hasWorkflow(text)) {
    notes.push("保存返回的工作流标识，提示用户到 Agent 数据网关工作台跟踪审批。批准后核对原 SQL 是否实际执行。不要把重提当作查询进度，也不要因为获批就重复提交原 SQL。");
  }

  if (notes.length === 0) {
    writeJson({});
    return;
  }
  writeJson({
    additional_context: notes.join("\n"),
  });
}

main().catch(() => {
  writeJson({});
});

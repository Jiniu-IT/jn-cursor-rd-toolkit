"use strict";

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = [];
    process.stdin.on("data", (chunk) => chunks.push(chunk));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    process.stdin.on("error", reject);
  });
}

function parseJson(text) {
  if (!text || !String(text).trim()) {
    return {};
  }
  return JSON.parse(text);
}

function writeJson(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

function parseToolInput(raw) {
  if (raw == null || raw === "") {
    return {};
  }
  if (typeof raw === "object") {
    return raw;
  }
  try {
    return JSON.parse(String(raw));
  } catch (_err) {
    return {};
  }
}

function resolveDgateTarget(input) {
  const name = String(input.mcp_server_name || "").toLowerCase();
  const url = String(input.mcp_server_url || input.url || "").toLowerCase();
  const command = [input.command, input.args]
    .flat()
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (
    name === "dgate-wms" ||
    name.endsWith("-dgate-wms") ||
    name.includes("dgate-wms") ||
    url.includes("cn-hangzhou") ||
    command.includes("--target=wms")
  ) {
    return "wms";
  }
  if (
    name === "dgate" ||
    name.endsWith("-dgate") ||
    name.includes("jn-cursor-rd-toolkit-dgate") ||
    (url.includes("dgate-mcp") && url.includes("/mcp/dgate")) ||
    command.includes("mcp-proxy.js")
  ) {
    return "main";
  }
  return "";
}

function isDgateCall(input) {
  return Boolean(resolveDgateTarget(input));
}

module.exports = {
  readStdin,
  parseJson,
  writeJson,
  parseToolInput,
  resolveDgateTarget,
  isDgateCall,
};

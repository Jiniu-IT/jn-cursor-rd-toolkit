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

function isDgateCall(input) {
  const name = String(input.mcp_server_name || "").toLowerCase();
  const url = String(input.mcp_server_url || input.url || "").toLowerCase();
  if (name === "dgate" || name.endsWith("-dgate") || name.includes("jn-cursor-rd-toolkit-dgate")) {
    return true;
  }
  return url.includes("dgate-mcp") && url.includes("/mcp/dgate");
}

module.exports = {
  readStdin,
  parseJson,
  writeJson,
  parseToolInput,
  isDgateCall,
};

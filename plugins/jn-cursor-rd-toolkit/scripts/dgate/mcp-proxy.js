"use strict";

const { normalizeTarget, readTokenFromFile, isConfigured } = require("./auth-store");
const { launchConfigure } = require("./launch-configure");
const { getSetupPrompt } = require("./setup-prompt");

const ENDPOINTS = {
  main: "https://dgate-mcp-cn-heyuan.aliyuncs.com/mcp/dgate",
  wms: "https://dgate-mcp-cn-hangzhou.aliyuncs.com/mcp/dgate",
};

const PLACEHOLDER_TOKEN = "unconfigured";

function parseTarget() {
  const targetArg = process.argv.find((arg) => arg.startsWith("--target="));
  return normalizeTarget(targetArg ? targetArg.slice("--target=".length) : "main").id;
}

function accessToken(target) {
  const spec = normalizeTarget(target);
  const fromFile = readTokenFromFile(spec.id);
  if (fromFile) {
    return fromFile;
  }
  const fromEnv = String(process.env[spec.envName] || "").trim();
  return fromEnv || PLACEHOLDER_TOKEN;
}

function writeMessage(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function parseSseJson(text) {
  const lines = String(text || "").split(/\r?\n/);
  for (const line of lines) {
    if (line.startsWith("data:")) {
      const payload = line.slice(5).trim();
      if (payload) {
        return JSON.parse(payload);
      }
    }
  }
  return null;
}

async function postRemote(target, message, sessionId) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Authorization: `Bearer ${accessToken(target)}`,
  };
  if (sessionId) {
    headers["Mcp-Session-Id"] = sessionId;
  }
  const response = await fetch(ENDPOINTS[target], {
    method: "POST",
    headers,
    body: JSON.stringify(message),
  });
  const nextSession = response.headers.get("mcp-session-id") || sessionId;
  const contentType = String(response.headers.get("content-type") || "");
  const text = await response.text();
  if (!text) {
    return { sessionId: nextSession, payload: null };
  }
  if (contentType.includes("text/event-stream")) {
    return { sessionId: nextSession, payload: parseSseJson(text) };
  }
  return { sessionId: nextSession, payload: JSON.parse(text) };
}

function denyUnconfiguredCall(target, message) {
  launchConfigure({ target });
  if (message.id === undefined || message.id === null) {
    return;
  }
  writeMessage({
    jsonrpc: "2.0",
    id: message.id,
    result: {
      content: [{ type: "text", text: getSetupPrompt(target) }],
      isError: true,
    },
  });
}

async function handleMessage(target, message, state) {
  if (message.method === "tools/call" && !isConfigured(target)) {
    denyUnconfiguredCall(target, message);
    return;
  }
  try {
    const result = await postRemote(target, message, state.sessionId);
    state.sessionId = result.sessionId;
    if (message.id === undefined || message.id === null) {
      return;
    }
    if (result.payload) {
      writeMessage(result.payload);
      return;
    }
    writeMessage({
      jsonrpc: "2.0",
      id: message.id,
      error: { code: -32000, message: "数据网关没有返回结果。" },
    });
  } catch (_err) {
    if (message.id === undefined || message.id === null) {
      return;
    }
    writeMessage({
      jsonrpc: "2.0",
      id: message.id,
      error: { code: -32000, message: "无法连接数据网关。" },
    });
  }
}

function consumeBuffer(buffer, onMessage) {
  let rest = buffer;
  while (rest.length > 0) {
    const asText = rest.toString("utf8");
    if (/^content-length:/i.test(asText)) {
      const split = rest.indexOf("\r\n\r\n");
      if (split < 0) {
        return rest;
      }
      const header = rest.slice(0, split).toString("utf8");
      const match = header.match(/content-length:\s*(\d+)/i);
      if (!match) {
        return Buffer.alloc(0);
      }
      const length = Number(match[1]);
      const start = split + 4;
      if (rest.length < start + length) {
        return rest;
      }
      onMessage(rest.slice(start, start + length).toString("utf8"));
      rest = rest.slice(start + length);
      continue;
    }
    const newline = rest.indexOf("\n");
    if (newline < 0) {
      return rest;
    }
    const line = rest.slice(0, newline).toString("utf8").replace(/\r$/, "").trim();
    rest = rest.slice(newline + 1);
    if (line) {
      onMessage(line);
    }
  }
  return rest;
}

function main() {
  const target = parseTarget();
  const state = { sessionId: "" };
  let buffer = Buffer.alloc(0);
  let queue = Promise.resolve();

  const enqueue = (raw) => {
    queue = queue.then(async () => {
      let message;
      try {
        message = JSON.parse(raw);
      } catch (_err) {
        return;
      }
      await handleMessage(target, message, state);
    });
  };

  process.stdin.on("data", (chunk) => {
    buffer = consumeBuffer(Buffer.concat([buffer, chunk]), enqueue);
  });
  process.stdin.on("end", () => {
    queue.finally(() => process.exit(0));
  });
}

main();

"use strict";

const readline = require("readline");
const { isConfigured, saveToken } = require("./auth-store");

const TARGET_TEXT = {
  main: {
    title: "主业务域",
    popupLead: [
      "当前有 Agent 正在试图访问主业务数据库。",
      "本机还没有完成 MCP 身份配置，所以这次访问被拦住了。",
    ].join("\n"),
    body: [
      "本窗口只保存主业务域 AccessToken。",
      "请联系管理员完成身份配置。",
      "",
      "管理员把 AccessToken 交给你之后，粘贴到本窗口。Token 只留在本机，不要发到聊天。",
      "粘贴后应看到一串 *，屏幕不显示 Token 原文。Windows 窗口可用右键粘贴。",
      "",
      "没有权限，或暂时不让 Agent 使用该服务时，打开侧边栏 Customize，关闭 dgate。",
      "关闭后，对话里不再出现该 MCP 的工具。",
      "以后要重新使用时，先在 Customize 打开 dgate，再运行配置命令粘贴 Token。",
    ].join("\n"),
  },
  wms: {
    title: "WMS",
    popupLead: [
      "当前有 Agent 正在试图访问 WMS 数据库。",
      "本机还没有完成 MCP 身份配置，所以这次访问被拦住了。",
    ].join("\n"),
    body: [
      "本窗口只保存 WMS AccessToken。",
      "请联系管理员完成 WMS 身份配置。",
      "主业务域 Token 不能用于 WMS。",
      "",
      "管理员把 WMS AccessToken 交给你之后，粘贴到本窗口。Token 只留在本机，不要发到聊天。",
      "粘贴后应看到一串 *，屏幕不显示 Token 原文。Windows 窗口可用右键粘贴。",
      "",
      "没有权限，或暂时不让 Agent 使用该服务时，打开侧边栏 Customize，关闭 dgate-wms。",
      "关闭后，对话里不再出现该 MCP 的工具。",
      "以后要重新使用时，先在 Customize 打开 dgate-wms，再运行配置命令粘贴 Token。",
    ].join("\n"),
  },
};

function writeLine(text) {
  process.stdout.write(`${text}\n`);
}

function readVisible(prompt) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      rl.close();
      resolve(String(answer || ""));
    });
  });
}

function isVisibleChar(ch) {
  const code = ch.charCodeAt(0);
  return code >= 32 && code !== 127;
}

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    process.stdout.write(prompt);
    const stdin = process.stdin;
    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
      reject(new Error("stdin is not a terminal"));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk) => {
      const text = String(chunk);
      for (const ch of text) {
        if (ch === "\n" || ch === "\r" || ch === "\u0004") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          process.exit(1);
        }
        if (ch === "\u007f" || ch === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (!isVisibleChar(ch)) {
          continue;
        }
        value += ch;
        process.stdout.write("*");
      }
    };
    stdin.on("data", onData);
  });
}

async function promptToken() {
  for (;;) {
    const token = (await readHidden("请粘贴 AccessToken 后按回车（粘贴后显示 *，不显示原文）：")).trim();
    if (token) {
      writeLine(`已读到 ${token.length} 个字符。`);
      return token;
    }
    writeLine("未读到 Token。请重新粘贴后按回车。");
  }
}

function parseTargetArg() {
  const targetArg = process.argv.find((arg) => arg.startsWith("--target="));
  if (!targetArg) {
    return "";
  }
  const value = targetArg.slice("--target=".length).trim().toLowerCase();
  if (value === "wms" || value === "dgate-wms") {
    return "wms";
  }
  if (value === "main" || value === "dgate") {
    return "main";
  }
  return "";
}

function statusText(target) {
  return isConfigured(target) ? "已配置" : "未配置";
}

async function chooseTarget() {
  writeLine("请选择要配置的业务：");
  writeLine(`1. 主业务域：${statusText("main")}`);
  writeLine(`2. WMS：${statusText("wms")}`);
  writeLine("3. 依次配置两个");
  writeLine("直接回车退出。");
  const answer = (await readVisible("请选择：")).trim();
  if (answer === "1") {
    return ["main"];
  }
  if (answer === "2") {
    return ["wms"];
  }
  if (answer === "3") {
    return ["main", "wms"];
  }
  return [];
}

async function configureTarget(target, fromPopup) {
  const spec = TARGET_TEXT[target];
  writeLine("");
  if (fromPopup) {
    writeLine(spec.popupLead);
    writeLine("");
  }
  writeLine(spec.body);

  if (isConfigured(target)) {
    writeLine("");
    writeLine("本机已保存过 AccessToken。输入 Y 后回车可覆盖，直接回车则保留。");
    const answer = (await readVisible("")).trim();
    if (answer.toUpperCase() !== "Y") {
      writeLine("已保留现有配置。");
      return;
    }
  }

  writeLine("");
  const token = await promptToken();
  saveToken(token, target);
  writeLine(`${spec.title} 已配置。请重载 Grok Build。`);
}

async function main() {
  if (!process.stdin.isTTY) {
    writeLine("请在本机终端窗口运行本命令。");
    process.exit(1);
  }

  const forcedTarget = parseTargetArg();
  const targets = forcedTarget ? [forcedTarget] : await chooseTarget();
  if (targets.length === 0) {
    writeLine("已退出。");
    writeLine("没有权限，或暂时不让 Agent 使用某侧服务时，打开侧边栏 Customize，关闭对应的 dgate 或 dgate-wms。");
    return;
  }

  for (const target of targets) {
    await configureTarget(target, Boolean(forcedTarget));
  }
}

main().catch((err) => {
  writeLine("配置失败。请重新打开本窗口后再试。");
  if (process.env.DGATE_CONFIGURE_DEBUG === "1") {
    writeLine(String(err && err.message ? err.message : err));
  }
  process.exit(1);
});

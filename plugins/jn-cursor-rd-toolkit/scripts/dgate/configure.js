"use strict";

const readline = require("readline");
const { isConfigured, saveToken } = require("./auth-store");

const OPENING_TEXT = `Agent 数据网关本机配置

请按下面步骤操作。Token 只贴在本窗口，不要发到聊天，也不要发给 Agent。

1. 确认账号管理员已经为你开通 Agent。不要自己新建 Agent。
2. 打开河源 Agent 数据网关控制台，进入你名下的 Agent，创建 AccessToken。完整 Token 只显示一次，请当场复制。
3. 回到本窗口，粘贴 Token，然后按回车。输入时屏幕不显示字符，这是正常的。
4. 看到“已配置”后，重载 Grok Build 窗口。
`;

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
          value = value.slice(0, -1);
          continue;
        }
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function promptToken() {
  for (;;) {
    const token = (await readHidden("请粘贴 AccessToken 后按回车：")).trim();
    if (token) {
      return token;
    }
    writeLine("未读到 Token。请重新粘贴后按回车。输入时屏幕不显示字符，这是正常的。");
  }
}

async function main() {
  if (!process.stdin.isTTY) {
    writeLine("请在弹出的配置窗口中运行本命令，不要通过聊天或管道传入 Token。");
    process.exit(1);
  }

  writeLine(OPENING_TEXT);

  if (isConfigured()) {
    writeLine("本机已保存过 AccessToken。覆盖请输入 Y 后按回车，保留现有配置请直接按回车。");
    const answer = (await readVisible("")).trim();
    if (answer.toUpperCase() !== "Y") {
      writeLine("已保留现有配置。如需更换 Token，请重新打开本窗口并选择覆盖。");
      return;
    }
  }

  const token = await promptToken();
  saveToken(token);
  writeLine("已配置。请重载 Grok Build 窗口，然后让 Agent 调用 acl_whoami，确认返回的是你自己的身份。");
}

main().catch((err) => {
  writeLine("配置失败。请重新打开本窗口后再试。");
  if (process.env.DGATE_CONFIGURE_DEBUG === "1") {
    writeLine(String(err && err.message ? err.message : err));
  }
  process.exit(1);
});

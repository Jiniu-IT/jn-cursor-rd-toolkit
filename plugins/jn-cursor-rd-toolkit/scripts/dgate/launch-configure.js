"use strict";

const path = require("path");
const { spawn } = require("child_process");
const { isConfigured, normalizeTarget, readLaunchSession, writeLaunchSession } = require("./auth-store");

function shouldSkipLaunch(sessionId, force, target) {
  if (process.env.DGATE_CONFIGURE_NO_LAUNCH === "1") {
    return true;
  }
  if (isConfigured(target)) {
    return true;
  }
  if (!force && sessionId && readLaunchSession() === `${sessionId}:${target}`) {
    return true;
  }
  return false;
}

function launchWindow(target) {
  const scriptDir = __dirname;
  const configureJs = path.join(scriptDir, "configure.js");
  const targetArg = `--target=${target}`;
  if (process.platform === "win32") {
    spawn(
      "cmd.exe",
      ["/c", "start", "DGate 配置", "/D", scriptDir, "cmd.exe", "/k", "node", "configure.js", targetArg],
      {
        detached: true,
        stdio: "ignore",
        windowsHide: false,
      }
    ).unref();
    return;
  }
  if (process.platform === "darwin") {
    const shellCmd = `cd ${JSON.stringify(scriptDir)} && node ${JSON.stringify(configureJs)} ${targetArg}`;
    spawn(
      "osascript",
      [
        "-e",
        'tell application "Terminal" to activate',
        "-e",
        `tell application "Terminal" to do script ${JSON.stringify(shellCmd)}`,
      ],
      { detached: true, stdio: "ignore" }
    ).unref();
  }
}

function launchConfigure(options) {
  const sessionId = options && options.sessionId ? String(options.sessionId) : "";
  const force = Boolean(options && options.force);
  const target = normalizeTarget(options && options.target).id;
  if (shouldSkipLaunch(sessionId, force, target)) {
    return false;
  }
  launchWindow(target);
  if (sessionId) {
    writeLaunchSession(`${sessionId}:${target}`);
  }
  return true;
}

module.exports = {
  launchConfigure,
};

if (require.main === module) {
  const sessionArg = process.argv.find((arg) => arg.startsWith("--session-id="));
  const targetArg = process.argv.find((arg) => arg.startsWith("--target="));
  const sessionId = sessionArg ? sessionArg.slice("--session-id=".length) : "";
  const target = targetArg ? targetArg.slice("--target=".length) : "main";
  const force = process.argv.includes("--force");
  launchConfigure({ sessionId, force, target });
}

"use strict";

const path = require("path");
const { spawn } = require("child_process");
const { isConfigured, readLaunchSession, writeLaunchSession } = require("./auth-store");

function shouldSkipLaunch(sessionId, force) {
  if (process.env.DGATE_CONFIGURE_NO_LAUNCH === "1") {
    return true;
  }
  if (isConfigured()) {
    return true;
  }
  if (!force && sessionId && readLaunchSession() === sessionId) {
    return true;
  }
  return false;
}

function launchWindow() {
  const scriptDir = __dirname;
  const configureJs = path.join(scriptDir, "configure.js");
  if (process.platform === "win32") {
    spawn("cmd.exe", ["/c", "start", "DGate 配置", "/D", scriptDir, "cmd.exe", "/k", "node", "configure.js"], {
      detached: true,
      stdio: "ignore",
      windowsHide: false,
    }).unref();
    return;
  }
  if (process.platform === "darwin") {
    const shellCmd = `cd ${JSON.stringify(scriptDir)} && node ${JSON.stringify(configureJs)}`;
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
  if (shouldSkipLaunch(sessionId, force)) {
    return false;
  }
  launchWindow();
  if (sessionId) {
    writeLaunchSession(sessionId);
  }
  return true;
}

module.exports = {
  launchConfigure,
};

if (require.main === module) {
  const sessionArg = process.argv.find((arg) => arg.startsWith("--session-id="));
  const sessionId = sessionArg ? sessionArg.slice("--session-id=".length) : "";
  const force = process.argv.includes("--force");
  launchConfigure({ sessionId, force });
}

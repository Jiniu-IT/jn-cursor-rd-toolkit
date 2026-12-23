"use strict";

const path = require("path");
const { spawn } = require("child_process");
const { isConfigured, normalizeTarget } = require("./auth-store");

function shouldSkipLaunch(target) {
  if (process.env.DGATE_CONFIGURE_NO_LAUNCH === "1") {
    return true;
  }
  if (isConfigured(target)) {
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
  const target = normalizeTarget(options && options.target).id;
  if (shouldSkipLaunch(target)) {
    return false;
  }
  launchWindow(target);
  return true;
}

module.exports = {
  launchConfigure,
};

if (require.main === module) {
  const targetArg = process.argv.find((arg) => arg.startsWith("--target="));
  const target = targetArg ? targetArg.slice("--target=".length) : "main";
  launchConfigure({ target });
}

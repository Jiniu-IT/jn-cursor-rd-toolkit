"use strict";

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { isConfigured, normalizeTarget, getAuthDir } = require("./auth-store");

const LAUNCH_COOLDOWN_MS = 15000;

function launchStampFile(target) {
  return path.join(getAuthDir(), `configure-${target}.launch`);
}

function recentlyLaunched(target) {
  try {
    return Date.now() - fs.statSync(launchStampFile(target)).mtimeMs < LAUNCH_COOLDOWN_MS;
  } catch (_err) {
    return false;
  }
}

function markLaunched(target) {
  try {
    fs.mkdirSync(getAuthDir(), { recursive: true });
    fs.writeFileSync(launchStampFile(target), `${Date.now()}\n`, { encoding: "utf8" });
  } catch (_err) {
    // The configure window can still open if the stamp cannot be written.
  }
}

function shouldSkipLaunch(target) {
  if (process.env.DGATE_CONFIGURE_NO_LAUNCH === "1") {
    return true;
  }
  if (isConfigured(target)) {
    return true;
  }
  if (recentlyLaunched(target)) {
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
  markLaunched(target);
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

"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const TARGETS = {
  main: {
    id: "main",
    serverName: "dgate",
    envName: "DGATE_MCP_AUTH",
    fileName: "mcp.auth",
  },
  wms: {
    id: "wms",
    serverName: "dgate-wms",
    envName: "DGATE_WMS_MCP_AUTH",
    fileName: "mcp-wms.auth",
  },
};

const ENV_NAME = TARGETS.main.envName;

function normalizeTarget(target) {
  const id = String(target || "main").trim().toLowerCase();
  if (id === "wms" || id === "dgate-wms") {
    return TARGETS.wms;
  }
  return TARGETS.main;
}

function getAuthDir() {
  return path.join(os.homedir(), ".cursor", "dgate");
}

function getAuthFile(target) {
  return path.join(getAuthDir(), normalizeTarget(target).fileName);
}

function getLaunchStampFile() {
  return path.join(getAuthDir(), "launch-session");
}

function ensureAuthDir() {
  const dir = getAuthDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  restrictPath(dir, true);
  return dir;
}

function restrictPath(targetPath, isDir) {
  if (process.platform === "win32") {
    const user = process.env.USERNAME || process.env.USER;
    if (!user) {
      return;
    }
    const grant = isDir ? `${user}:(OI)(CI)F` : `${user}:F`;
    try {
      execFileSync("icacls", [targetPath, "/inheritance:r", "/grant:r", grant], {
        stdio: "ignore",
        windowsHide: true,
      });
    } catch (_err) {
      // Keep the file even if ACL tightening fails; hooks still treat the file as the source of truth.
    }
    return;
  }
  fs.chmodSync(targetPath, isDir ? 0o700 : 0o600);
}

function readTokenFromFile(target) {
  const file = getAuthFile(target);
  if (!fs.existsSync(file)) {
    return "";
  }
  return fs.readFileSync(file, "utf8").trim();
}

function isConfigured(target) {
  return readTokenFromFile(target).length > 0;
}

function writeSecretFile(token, target) {
  ensureAuthDir();
  const file = getAuthFile(target);
  fs.writeFileSync(file, `${token}\n`, { encoding: "utf8", mode: 0o600 });
  restrictPath(file, false);
}

function setWindowsUserEnv(target) {
  const spec = normalizeTarget(target);
  const authFile = getAuthFile(spec.id).replace(/'/g, "''");
  const script = [
    `$p = '${authFile}'`,
    "$v = [System.IO.File]::ReadAllText($p).Trim()",
    `[Environment]::SetEnvironmentVariable('${spec.envName}', $v, 'User')`,
    "Add-Type -Namespace Win32 -Name NativeMethods -MemberDefinition '[DllImport(\"user32.dll\", SetLastError=true, CharSet=CharSet.Auto)] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);'",
    "$r = [UIntPtr]::Zero",
    "[Win32.NativeMethods]::SendMessageTimeout([IntPtr]0xffff, 0x1A, [UIntPtr]::Zero, 'Environment', 2, 5000, [ref]$r) | Out-Null",
  ].join("; ");
  execFileSync("powershell.exe", ["-NoProfile", "-Command", script], {
    stdio: "ignore",
    windowsHide: true,
  });
}

function macEnvCommand() {
  return [
    'MAIN=""; WMS="";',
    'if [ -s "$HOME/.cursor/dgate/mcp.auth" ]; then MAIN="$(tr -d \'\\r\\n\' < "$HOME/.cursor/dgate/mcp.auth")"; fi;',
    'if [ -s "$HOME/.cursor/dgate/mcp-wms.auth" ]; then WMS="$(tr -d \'\\r\\n\' < "$HOME/.cursor/dgate/mcp-wms.auth")"; fi;',
    'if [ -n "$MAIN" ]; then launchctl setenv DGATE_MCP_AUTH "$MAIN"; fi;',
    'if [ -n "$WMS" ]; then launchctl setenv DGATE_WMS_MCP_AUTH "$WMS"; fi',
  ].join(" ");
}

function setMacUserEnv() {
  execFileSync("/bin/sh", ["-c", macEnvCommand()], { stdio: "ignore" });
  const agentDir = path.join(os.homedir(), "Library", "LaunchAgents");
  fs.mkdirSync(agentDir, { recursive: true });
  const plistPath = path.join(agentDir, "com.jiniu.dgate-mcp-auth.plist");
  const command = macEnvCommand()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.jiniu.dgate-mcp-auth</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/sh</string>
    <string>-c</string>
    <string>${command}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
</dict>
</plist>
`;
  fs.writeFileSync(plistPath, plist, { encoding: "utf8", mode: 0o600 });
  fs.chmodSync(plistPath, 0o600);
  try {
    execFileSync("launchctl", ["unload", plistPath], { stdio: "ignore" });
  } catch (_err) {
    // First install has nothing to unload.
  }
  execFileSync("launchctl", ["load", plistPath], { stdio: "ignore" });
}

function saveToken(token, target) {
  const value = String(token || "").trim();
  if (!value) {
    throw new Error("empty token");
  }
  const spec = normalizeTarget(target);
  writeSecretFile(value, spec.id);
  if (process.platform === "win32") {
    setWindowsUserEnv(spec.id);
    return;
  }
  if (process.platform === "darwin") {
    setMacUserEnv();
    return;
  }
  throw new Error("unsupported platform");
}

function readLaunchSession() {
  const file = getLaunchStampFile();
  if (!fs.existsSync(file)) {
    return "";
  }
  return fs.readFileSync(file, "utf8").trim();
}

function writeLaunchSession(sessionId) {
  ensureAuthDir();
  fs.writeFileSync(getLaunchStampFile(), `${sessionId}\n`, { encoding: "utf8", mode: 0o600 });
}

module.exports = {
  ENV_NAME,
  TARGETS,
  normalizeTarget,
  getAuthDir,
  getAuthFile,
  isConfigured,
  saveToken,
  readLaunchSession,
  writeLaunchSession,
};

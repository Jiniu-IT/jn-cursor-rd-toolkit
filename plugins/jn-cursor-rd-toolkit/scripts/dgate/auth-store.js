"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const ENV_NAME = "DGATE_MCP_AUTH";

function getAuthDir() {
  return path.join(os.homedir(), ".cursor", "dgate");
}

function getAuthFile() {
  return path.join(getAuthDir(), "mcp.auth");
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

function restrictPath(target, isDir) {
  if (process.platform === "win32") {
    const user = process.env.USERNAME || process.env.USER;
    if (!user) {
      return;
    }
    const grant = isDir ? `${user}:(OI)(CI)F` : `${user}:F`;
    try {
      execFileSync("icacls", [target, "/inheritance:r", "/grant:r", grant], {
        stdio: "ignore",
        windowsHide: true,
      });
    } catch (_err) {
      // Keep the file even if ACL tightening fails; hooks still treat the file as the source of truth.
    }
    return;
  }
  fs.chmodSync(target, isDir ? 0o700 : 0o600);
}

function readTokenFromFile() {
  const file = getAuthFile();
  if (!fs.existsSync(file)) {
    return "";
  }
  return fs.readFileSync(file, "utf8").trim();
}

function isConfigured() {
  return readTokenFromFile().length > 0;
}

function writeSecretFile(token) {
  ensureAuthDir();
  const file = getAuthFile();
  fs.writeFileSync(file, `${token}\n`, { encoding: "utf8", mode: 0o600 });
  restrictPath(file, false);
}

function setWindowsUserEnv() {
  const authFile = getAuthFile().replace(/'/g, "''");
  const script = [
    `$p = '${authFile}'`,
    "$v = [System.IO.File]::ReadAllText($p).Trim()",
    `[Environment]::SetEnvironmentVariable('${ENV_NAME}', $v, 'User')`,
    "Add-Type -Namespace Win32 -Name NativeMethods -MemberDefinition '[DllImport(\"user32.dll\", SetLastError=true, CharSet=CharSet.Auto)] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);'",
    "$r = [UIntPtr]::Zero",
    "[Win32.NativeMethods]::SendMessageTimeout([IntPtr]0xffff, 0x1A, [UIntPtr]::Zero, 'Environment', 2, 5000, [ref]$r) | Out-Null",
  ].join("; ");
  execFileSync("powershell.exe", ["-NoProfile", "-Command", script], {
    stdio: "ignore",
    windowsHide: true,
  });
}

function setMacUserEnv() {
  execFileSync(
    "/bin/sh",
    ["-c", `launchctl setenv ${ENV_NAME} "$(tr -d '\\r\\n' < "$HOME/.cursor/dgate/mcp.auth")"`],
    { stdio: "ignore" }
  );
  const agentDir = path.join(os.homedir(), "Library", "LaunchAgents");
  fs.mkdirSync(agentDir, { recursive: true });
  const plistPath = path.join(agentDir, "com.jiniu.dgate-mcp-auth.plist");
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
    <string>launchctl setenv ${ENV_NAME} "$(tr -d '\\r\\n' &lt; "$HOME/.cursor/dgate/mcp.auth")"</string>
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

function saveToken(token) {
  const value = String(token || "").trim();
  if (!value) {
    throw new Error("empty token");
  }
  writeSecretFile(value);
  if (process.platform === "win32") {
    setWindowsUserEnv();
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
  getAuthDir,
  getAuthFile,
  isConfigured,
  saveToken,
  readLaunchSession,
  writeLaunchSession,
};

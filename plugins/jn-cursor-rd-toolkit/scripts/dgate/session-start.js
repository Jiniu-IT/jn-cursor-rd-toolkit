"use strict";

const { isConfigured } = require("./auth-store");
const { launchConfigure } = require("./launch-configure");
const { SETUP_PROMPT } = require("./setup-prompt");
const { readStdin, parseJson, writeJson } = require("./hook-io");

async function main() {
  let input = {};
  try {
    input = parseJson(await readStdin());
  } catch (_err) {
    input = {};
  }

  if (isConfigured("main")) {
    writeJson({});
    return;
  }

  launchConfigure({ sessionId: input.session_id || "", force: false, target: "main" });
  writeJson({
    additional_context: SETUP_PROMPT,
  });
}

main().catch(() => {
  writeJson({});
});

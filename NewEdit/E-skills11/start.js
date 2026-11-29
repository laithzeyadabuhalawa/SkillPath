"use strict";

const path = require("node:path");
const { spawn } = require("node:child_process");
let dotenv;
try {
  dotenv = require(path.join(__dirname, "Backend", "node_modules", "dotenv"));
} catch (_) {
  console.error("Backend packages are not installed yet. Run `npm run install:backend` once, then run `npm start` again.");
  process.exit(1);
}

dotenv.config({ path: path.join(__dirname, "Securty", ".env") });

const port = Number.parseInt(process.env.PORT || "3000", 10);
const siteUrl = process.env.SKILLPATH_URL || `http://localhost:${port}`;
const healthUrl = `http://127.0.0.1:${port}/api/health`;
let serverProcess = null;

async function isSkillPathRunning() {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(1000) });
    if (!response.ok) return false;
    const health = await response.json();
    return health.service === "skillpath";
  } catch (_) {
    return false;
  }
}

function openBrowser() {
  const command = process.platform === "darwin"
    ? "open"
    : process.platform === "win32"
      ? "cmd"
      : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", siteUrl] : [siteUrl];
  const browser = spawn(command, args, { detached: true, stdio: "ignore" });
  let fallbackShown = false;
  const showFallback = () => {
    if (fallbackShown) return;
    fallbackShown = true;
    console.log(`If the browser did not open, visit: ${siteUrl}`);
  };
  browser.once("error", showFallback);
  browser.once("exit", (code) => { if (code !== 0) showFallback(); });
  browser.unref();
  console.log(`Opening SkillPath in your browser: ${siteUrl}`);
}

async function waitUntilReady() {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (serverProcess.exitCode !== null) return false;
    if (await isSkillPathRunning()) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

async function start() {
  if (await isSkillPathRunning()) {
    console.log(`SkillPath is already running at ${siteUrl}`);
    openBrowser();
    return;
  }

  serverProcess = spawn(process.execPath, [path.join(__dirname, "Backend", "server.js")], {
    cwd: __dirname,
    env: process.env,
    stdio: "inherit",
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      if (serverProcess && serverProcess.exitCode === null) serverProcess.kill(signal);
    });
  }

  serverProcess.once("error", (error) => {
    console.error("Could not start the SkillPath server:", error.message);
    process.exitCode = 1;
  });
  serverProcess.once("exit", (code) => {
    process.exitCode = code || 0;
  });

  if (await waitUntilReady()) {
    console.log(`SkillPath is ready at ${siteUrl}. Press Ctrl+C here to stop it.`);
    openBrowser();
    return;
  }

  console.error(`SkillPath did not become ready within 20 seconds. Check the server output above. Expected address: ${siteUrl}`);
  if (serverProcess.exitCode === null) serverProcess.kill("SIGTERM");
  process.exitCode = 1;
}

start().catch((error) => {
  console.error("Could not launch SkillPath:", error.message);
  process.exitCode = 1;
});

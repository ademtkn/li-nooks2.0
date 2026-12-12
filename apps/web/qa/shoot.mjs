#!/usr/bin/env node
/**
 * Before/after screenshots without extra dependencies: Node 22+ and a local Chrome.
 *
 *   node apps/web/qa/shoot.mjs --base http://127.0.0.1:3977 --prefix before \
 *     --out apps/web/qa/screenshots/student-web --set kid
 *
 * Sets: kid, portals, all. Extra routes: --routes /kid/home,/dashboard/students.
 * Reports the HTTP status and horizontal overflow of every shot. Synthetic demo data only.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SETS = {
  kid: [
    "/kid",
    "/kid/home",
    "/kid/explore",
    "/kid/book/1",
    "/kid/reader/1",
    "/kid/quiz/1",
    "/kid/library",
    "/kid/assignments",
    "/kid/profile",
    "/kid/settings",
  ],
  portals: [
    "/login",
    "/dashboard",
    "/dashboard/classes",
    "/dashboard/students",
    "/dashboard/reading",
    "/dashboard/assignments",
    "/dashboard/quizzes",
    "/dashboard/library",
    "/dashboard/reports",
    "/dashboard/profile",
    "/login-deputy",
    "/deputy-dashboard",
  ],
};
SETS.all = [...SETS.kid, ...SETS.portals];

function readArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) out[argv[i].replace(/^--/, "")] = argv[i + 1];
  return out;
}

const args = readArgs(process.argv.slice(2));
const base = args.base ?? "http://127.0.0.1:3000";
const prefix = args.prefix ?? "shot";
const out = args.out ?? "apps/web/qa/screenshots/shots";
const widths = (args.widths ?? "390,768,1280").split(",").map(Number);
const routes = args.routes ? args.routes.split(",") : (SETS[args.set ?? "kid"] ?? SETS.kid);
const chromePath =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = Number(args.port ?? 9351);
const maxHeight = Number(args.maxHeight ?? 4200);
const settleMs = Number(args.settle ?? 1800);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const pending = new Map();
    const listeners = [];
    let next = 0;
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const { ok, fail } = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) fail(new Error(message.error.message));
        else ok(message.result);
      } else for (const listener of listeners) listener(message);
    };
    ws.onerror = () => reject(new Error("CDP socket failed"));
    ws.onopen = () =>
      resolve({
        send: (method, params = {}) =>
          new Promise((ok, fail) => {
            next += 1;
            pending.set(next, { ok, fail });
            ws.send(JSON.stringify({ id: next, method, params }));
          }),
        on: (listener) => listeners.push(listener),
        close: () => ws.close(),
      });
  });
}

async function waitForChrome() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch {
      /* Chrome is still starting */
    }
    await wait(250);
  }
  throw new Error("Chrome did not start");
}

const slug = (route) => route.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-") || "home";

async function shoot(route, width) {
  const target = await (
    await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })
  ).json();
  const page = await connect(target.webSocketDebuggerUrl);
  let status = 0;
  page.on((message) => {
    if (message.method === "Network.responseReceived" && message.params.type === "Document")
      status ||= message.params.response.status;
  });
  try {
    await page.send("Page.enable");
    await page.send("Network.enable");
    await page.send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    const url = `${base}${route}${route.includes("?") ? "&" : "?"}lang=${args.lang ?? "en"}`;
    await page.send("Page.navigate", { url });
    await wait(settleMs);
    const probe = await page.send("Runtime.evaluate", {
      returnByValue: true,
      expression:
        "JSON.stringify({h: document.documentElement.scrollHeight, o: document.documentElement.scrollWidth > innerWidth + 1})",
    });
    const { h, o } = JSON.parse(probe.result.value);
    const height = Math.min(Math.max(h, 600), maxHeight);
    await page.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    await wait(300);
    const shot = await page.send("Page.captureScreenshot", { format: "png" });
    const file = join(out, `${prefix}_${slug(route)}_${width}.png`);
    writeFileSync(file, Buffer.from(shot.data, "base64"));
    console.log(
      `${String(status).padEnd(4)} ${route.padEnd(26)} ${String(width).padEnd(5)} h=${String(h).padEnd(5)} overflow=${o}`,
    );
  } finally {
    page.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {});
  }
}

mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "lk-shoot-"));
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--disable-gpu",
    "--hide-scrollbars",
    "about:blank",
  ],
  { stdio: "ignore" },
);
try {
  await waitForChrome();
  for (const route of routes) for (const width of widths) await shoot(route, width);
} finally {
  const closed = new Promise((resolve) => chrome.once("exit", resolve));
  chrome.kill();
  await Promise.race([closed, wait(3000)]);
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}

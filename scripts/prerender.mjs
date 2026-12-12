/**
 * Renders every route to static HTML after a build.
 *
 *   node scripts/prerender.mjs        (runs as part of `npm run build`)
 *
 * Why this exists: a client-rendered SPA serves `<div id="root"></div>` to any
 * crawler that does not execute JavaScript. Every per-page title, description
 * and JSON-LD block the app sets at runtime is invisible to them. Prerendering
 * puts that markup in the response body instead.
 *
 * How it works: serve the build, drive a real Chrome over the DevTools
 * Protocol, wait for each route to finish rendering, and write the resulting
 * DOM to dist/ (see fileFor in routes.mjs for the file names). Static hosts
 * serve those files directly.
 *
 * It writes three kinds of output:
 *
 *   dist/og/<kind>-<slug>.jpg   a 1200x630 link-preview card per page, a
 *                               screenshot of the app's own /og/... route
 *   dist/<route>.html           every route in routes.mjs
 *   dist/404.html               the not-found page, which Netlify serves with
 *                               a real 404 status for any URL matching no file
 *
 * Order matters. Until a route's file exists, the preview server answers with
 * dist/index.html, so the home page is rendered LAST: every other page is then
 * built from the untouched shell rather than from the home page's markup, and
 * nothing of the home page can leak into them.
 *
 * The app still boots normally on top of the static markup, so the theme
 * toggle and the contact form behave as before.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { platform } from "node:process";
import { NOT_FOUND, ROUTES, fileFor } from "./routes.mjs";

const PORT = 4178;
const CDP_PORT = 9377;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = "dist";

if (typeof WebSocket === "undefined") {
  console.error("Prerendering needs Node 22+ (built-in WebSocket client).");
  process.exit(1);
}
if (!existsSync(join(OUT, "index.html"))) {
  console.error("dist/index.html missing — run the build first.");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME = {
  win32: [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
  ],
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium"
  ],
  linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]
};

// CHROME_PATH wins: CI images (Netlify included) ship no system Chrome, so
// scripts/netlify-build.sh downloads one and passes its path in.
const chromePath = [process.env.CHROME_PATH, ...(CHROME[platform] ?? CHROME.linux)]
  .filter(Boolean)
  .find(existsSync);
if (!chromePath) {
  console.error(`No Chrome/Edge found for platform "${platform}". Set CHROME_PATH to one.`);
  process.exit(1);
}

// Build containers usually run without the kernel features Chrome's sandbox
// needs, and with a /dev/shm too small for it. Only relaxed under CI.
const IN_CI = Boolean(process.env.CI || process.env.NETLIFY);

async function waitFor(url, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      await fetch(url);
      return true;
    } catch {
      await sleep(500);
    }
  }
  return false;
}

const preview = spawn(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "preview", "--port", String(PORT), "--strictPort"],
  { stdio: "ignore" }
);
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${process.cwd()}/.audit/prerender-chrome`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    ...(IN_CI ? ["--no-sandbox", "--disable-dev-shm-usage"] : [])
  ],
  { stdio: "ignore" }
);

const cleanup = () => {
  try { chrome.kill(); } catch {}
  try { preview.kill(); } catch {}
};
process.on("exit", cleanup);
process.on("SIGINT", () => { cleanup(); process.exit(130); });

if (!(await waitFor(BASE)) || !(await waitFor(`http://127.0.0.1:${CDP_PORT}/json/version`))) {
  console.error("Preview server or Chrome failed to start.");
  cleanup();
  process.exit(1);
}

const version = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = () => rej(new Error("CDP connect failed"));
});

let id = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  }
};
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const msg = { id: ++id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    pending.set(msg.id, { resolve, reject });
    ws.send(JSON.stringify(msg));
  });

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Page.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);

const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};

/**
 * Resolve once the app has actually rendered, rather than after a fixed wait.
 * The robots meta tag is the signal that the page's own head has been set: it
 * is not in index.html, only useDocumentHead adds it.
 */
const READY = `(async () => {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    const root = document.getElementById('root');
    const rendered = root && root.children.length > 0;
    const titled = document.title && document.title.trim().length > 0;
    const headSet = document.querySelector('meta[name=robots]');
    if (rendered && titled && headSet) return true;
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
})()`;

/** Resolve once a link-preview card has its fonts and portrait loaded. */
const CARD_READY = `(async () => {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (document.querySelector('[data-og-missing]')) return 'missing';
    if (document.querySelector('[data-og-ready]')) return 'ready';
    await new Promise(r => setTimeout(r, 100));
  }
  return 'timeout';
})()`;

/**
 * Strip the theme class before serialising. Baking in whichever theme the
 * prerenderer happened to use would give every visitor with the opposite
 * preference a flash of the wrong colours; the inline script in index.html
 * re-applies the right one before paint.
 */
const SERIALISE = `(() => {
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.style.removeProperty('color-scheme');

  // Preload the font files this page actually used. The browser otherwise
  // finds them only after downloading and parsing the stylesheet, and the
  // first paint is in a fallback font that then swaps. Read from what was
  // really fetched, so the list is right for each page and cannot go stale
  // when a font file's hashed name changes.
  document.head.querySelectorAll('link[rel=preload][as=font]').forEach((el) => el.remove());
  const fonts = [...new Set(
    performance.getEntriesByType('resource')
      .map((e) => new URL(e.name))
      .filter((u) => u.origin === location.origin && u.pathname.endsWith('.woff2'))
      .map((u) => u.pathname)
  )].sort();
  const anchor = document.head.querySelector('link[rel=stylesheet]');
  for (const href of fonts) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'font';
    link.type = 'font/woff2';
    link.crossOrigin = '';
    link.href = href;
    document.head.insertBefore(link, anchor);
  }

  return '<!DOCTYPE html>\\n' + document.documentElement.outerHTML;
})()`;

let failed = 0;

// --- link-preview cards -----------------------------------------------------

const CARD = { width: 1200, height: 630 };
const cards = ROUTES.filter((r) => r.card);

await send(
  "Emulation.setDeviceMetricsOverride",
  { ...CARD, deviceScaleFactor: 1, mobile: false },
  sessionId
);

for (const { card } of cards) {
  await send("Page.navigate", { url: BASE + card.from }, sessionId);
  const state = await evaluate(CARD_READY);
  if (state !== "ready") {
    console.error(`  ${card.from}: link-preview card ${state === "missing" ? "has no content" : "did not finish loading"}`);
    failed++;
    continue;
  }
  const { data } = await send(
    "Page.captureScreenshot",
    { format: "jpeg", quality: 88, clip: { x: 0, y: 0, ...CARD, scale: 1 } },
    sessionId
  );
  const file = join(OUT, card.file);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(data, "base64"));
}
console.log(`  ${cards.length - failed} link-preview cards written to ${OUT}/og/`);

await send("Emulation.clearDeviceMetricsOverride", {}, sessionId);

// --- pages ------------------------------------------------------------------

// Home last: see the note on order at the top of this file.
const routes = [
  ...ROUTES.map((r) => r.path).filter((p) => p !== "/"),
  NOT_FOUND.path,
  "/"
];

for (const route of routes) {
  await send("Page.navigate", { url: BASE + route }, sessionId);
  const ready = await evaluate(READY);
  if (!ready) {
    console.error(`  ${route}: did not finish rendering — left as SPA fallback`);
    failed++;
    continue;
  }
  // Let any post-render head updates and font loads settle before serialising.
  await evaluate("document.fonts.ready.then(() => true)");
  await sleep(350);

  const html = await evaluate(SERIALISE);
  const file = join(OUT, fileFor(route));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);

  const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
  console.log(`  ${route.padEnd(40)} ${kb} kB`);
}

ws.close();
cleanup();

if (failed) {
  console.error(`\nPrerender FAILED for ${failed} page(s) or card(s).`);
  process.exit(1);
}
console.log(`\nPrerendered ${routes.length} pages to static HTML.`);
process.exit(0);

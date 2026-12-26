/**
 * Checks the production build: first the files in dist/, then every page
 * rendered in headless Chrome.
 *
 *   npm run audit              # build, check everything, exit 1 on failure
 *   npm run audit -- --shots   # also write screenshots to .audit/
 *
 * Without rebuilding (after a build):
 *
 *   node scripts/audit.mjs --static                # only the checks that read dist/ (seconds, no Chrome)
 *   node scripts/audit.mjs --only=rag-development-services    # one page; "home" and "404" also work
 *   node scripts/audit.mjs --url=http://127.0.0.1:8080       # a running dev server
 *   node scripts/audit.mjs --url=<the live address>          # the live site (site.url in src/data/profile.ts)
 *
 * No dependencies: it drives Chrome over the DevTools Protocol using Node's
 * built-in WebSocket, and starts/stops `vite preview` itself.
 *
 * What it catches that a build does not:
 *   - text colours that fail WCAG AA, measured on the RENDERED pixels with
 *     alpha composited over the real backdrop
 *   - console errors and React warnings (dev warnings are stripped from
 *     production builds, so --url against the dev server catches more)
 *   - heading-level skips, missing landmarks, unlabelled controls
 *   - horizontal overflow at phone width
 *   - the theme toggle failing on first click for a dark-OS visitor
 *   - what a search engine or an AI crawler is actually served: the title,
 *     description, robots directive, canonical link, link-preview image and
 *     structured data of every page, read from the static HTML (most AI
 *     crawlers do not run JavaScript) and again after the app has booted
 *   - a sitemap, robots.txt or llms.txt that disagrees with the routes
 *   - an orphan page, a soft 404, anything a page loads from another site
 *   - a page that moved without a redirect, or an old address still in use
 *   - copy that repeats itself: the same run of words in two places, a
 *     question asked on two pages, a stock marketing phrase
 *   - the site's address written anywhere but src/data/profile.ts
 *
 * Against a real host (any --url that is not this machine) it also checks what
 * only a host can show: unknown URLs answer 404, every route answers a plain
 * 200 with no redirect, every page that moved answers a 301.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { platform } from "node:process";
import { join } from "node:path";
import { NOT_FOUND, ROUTES as ROUTE_LIST, SITE_URL, fileFor } from "./routes.mjs";
import { homeFaqs, offerings, pages, posts, profile, projects, services, site, studies } from "./content.mjs";
import { MOVED } from "./moves.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.some((a) => a === `--${name}`);
const opt = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const WANT_SHOTS = flag("shots");
const STATIC_ONLY = flag("static");
const EXTERNAL_URL = opt("url", null);
const BASE = (EXTERNAL_URL ?? "http://127.0.0.1:4173").replace(/\/+$/, "");
const SHOT_DIR = opt("out", ".audit");
const CDP_PORT = Number(opt("port", "9333"));
const ONLY = opt("only", null);

// Status codes and response headers mean nothing on `vite preview` or the dev
// server (both answer 200 for everything), so those checks run only against a
// real host. --live forces them, which is how the checks themselves are tested.
const IS_THIS_MACHINE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(BASE);
const LIVE = flag("live") || (Boolean(EXTERNAL_URL) && !IS_THIS_MACHINE);

if (STATIC_ONLY && EXTERNAL_URL) {
  console.error("--static reads the files in dist/ and cannot be combined with --url.");
  process.exit(1);
}

/** The address of every page. */
const ROUTES = ROUTE_LIST.map((r) => r.path);

/** Every page that gets rendered and checked: the routes, plus the 404 page. */
const ALL_PAGES = [
  ...ROUTE_LIST.map((r) => ({ path: r.path, kind: r.kind, noindex: r.noindex })),
  { path: NOT_FOUND.path, kind: "notfound" }
];

// Taken without the slashes around it ("case-studies/<slug>"): Git Bash rewrites
// an argument that starts with one into a Windows path.
const named = ONLY?.replace(/^\/+|\/+$/g, "");
const only = ONLY === null ? null : ALL_PAGES.find((p) => p.path.replace(/^\/|\/$/g, "") === (named === "home" ? "" : named))?.path ?? ONLY;
const PAGES = ALL_PAGES.filter((p) => !only || p.path === only);
if (!PAGES.length) {
  console.error(
    `--only=${ONLY} matches no page. Use "home", or one of:\n` +
      ALL_PAGES.filter((p) => p.path !== "/").map((p) => `  ${p.path.replace(/^\/|\/$/g, "")}`).join("\n")
  );
  process.exit(1);
}

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, mobile: false },
  { name: "mobile", width: 390, height: 844, mobile: true }
];

if (typeof WebSocket === "undefined") {
  console.error("This script needs Node 22+ (for the built-in WebSocket client).");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME_CANDIDATES = {
  win32: [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
  ],
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
  ],
  linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]
};

function findChrome() {
  const found = (CHROME_CANDIDATES[platform] ?? CHROME_CANDIDATES.linux).find(existsSync);
  if (!found) {
    console.error(`No Chrome/Edge found for platform "${platform}". Pass --chrome=<path>.`);
    process.exit(1);
  }
  return opt("chrome", found);
}

async function waitForHttp(url, attempts = 40) {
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

/** Minimal CDP client. `send` returns the command result; page events feed listeners. */
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error(`Could not connect to ${wsUrl}`));
  });

  let id = 0;
  const pending = new Map();
  const listeners = [];

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      return;
    }
    for (const fn of listeners) fn(msg);
  };

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const msg = { id: ++id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      pending.set(msg.id, { resolve, reject });
      ws.send(JSON.stringify(msg));
    });

  return { ws, send, onEvent: (fn) => listeners.push(fn) };
}

// --- colour maths -----------------------------------------------------------

const channels = (css) => (css.match(/[\d.]+/g) ?? []).map(Number);

/** Composite an rgba() colour over its backdrop. Measuring alpha text raw
 *  reports the opaque value and hides real failures. */
function flatten(fg, bg) {
  const f = channels(fg);
  const b = channels(bg);
  const a = f.length > 3 ? f[3] : 1;
  return [0, 1, 2].map((i) => Math.round(f[i] * a + (b[i] ?? 255) * (1 - a)));
}

function relativeLuminance([r, g, b]) {
  const lin = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrast(fgRgb, bgCss) {
  const l1 = relativeLuminance(fgRgb);
  const l2 = relativeLuminance(channels(bgCss));
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

// --- in-page collectors -----------------------------------------------------

const COLLECT_TEXT = `(() => {
  const bg = getComputedStyle(document.body).backgroundColor;
  const seen = new Set();
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const ownText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!ownText) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const key = cs.color + '|' + cs.fontSize + '|' + cs.fontWeight;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      color: cs.color, backdrop: bg, size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight),
      sample: el.textContent.trim().slice(0, 40),
      where: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '')
    });
  }
  return out;
})()`;

const COLLECT_ANCHORS = `(() => {
  // Every same-page anchor must have a target on the page it renders on.
  // A bare "#about" in a header that also renders on /blog/ resolves to
  // /blog/#about, which exists nowhere and silently does nothing.
  const broken = [];
  for (const a of document.querySelectorAll('a[href]')) {
    const raw = a.getAttribute('href');
    if (!raw || !raw.startsWith('#') || raw === '#') continue;
    const id = decodeURIComponent(raw.slice(1));
    if (!document.getElementById(id)) {
      broken.push({ href: raw, text: (a.textContent || '').trim().slice(0, 30) });
    }
  }
  // Report internal links too, so a typo in a page's address is visible.
  const internal = [...document.querySelectorAll('a[href^="/"]')]
    .map(a => a.getAttribute('href'))
    .filter(h => h && !h.startsWith('//'));
  // Absolute links with a fragment ("/#about") are what the shared header uses,
  // so the bare-hash check above never sees them. They are checked after every
  // route has rendered, against the ids on the route they point at.
  const hashed = [...document.querySelectorAll('a[href^="/"]')]
    .map(a => ({ href: a.getAttribute('href'), text: (a.textContent || '').trim().slice(0, 30) }))
    .filter(l => l.href && !l.href.startsWith('//') && /#./.test(l.href));
  const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
  return { broken, internal: [...new Set(internal)], hashed, ids };
})()`;

/** The same shape readHead() produces from a file, so one set of checks
 *  serves both the static HTML and the page after the app has booted. */
const COLLECT_HEAD = `(() => {
  const meta = (sel, attr) => document.querySelector(sel)?.getAttribute(attr ?? 'content') ?? null;
  return {
    title: document.title,
    description: meta('meta[name=description]'),
    robots: meta('meta[name=robots]'),
    canonical: meta('link[rel=canonical]', 'href'),
    ogTitle: meta('meta[property="og:title"]'),
    ogImage: meta('meta[property="og:image"]'),
    ogUrl: meta('meta[property="og:url"]'),
    ogType: meta('meta[property="og:type"]'),
    ogSiteName: meta('meta[property="og:site_name"]'),
    twitterCard: meta('meta[name="twitter:card"]'),
    jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map(el => el.textContent),
    text: document.body.textContent
  };
})()`;

const COLLECT_STRUCTURE = `(() => {
  const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => Number(h.tagName[1]));
  const skips = [];
  levels.forEach((lvl, i) => { if (i && lvl - levels[i - 1] > 1) skips.push(levels[i - 1] + '->' + lvl); });
  const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
  return {
    h1Count: document.querySelectorAll('h1').length,
    headingSkips: skips,
    hasMain: !!document.querySelector('main'),
    hasHeader: !!document.querySelector('header'),
    // A section without an id cannot be linked to, and misses the
    // scroll-margin that keeps its heading clear of the fixed header.
    sectionsWithoutId: document.querySelectorAll('main section:not([id])').length,
    duplicateIds: [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))],
    imgsMissingAlt: [...document.querySelectorAll('img')].filter(i => !i.getAttribute('alt')).length,
    unlabelledLinks: [...document.querySelectorAll('a')]
      .filter(a => !a.textContent.trim() && !a.getAttribute('aria-label')).length,
    unlabelledButtons: [...document.querySelectorAll('button')]
      .filter(b => !b.textContent.trim() && !b.getAttribute('aria-label')).length,
    overflowsX: document.documentElement.scrollWidth > window.innerWidth + 1
  };
})()`;

// --- results ----------------------------------------------------------------

const failures = [];
const note = (msg) => failures.push(msg);

function finish() {
  if (failures.length) {
    console.error(`\nFAILED — ${failures.length} issue(s):\n`);
    for (const f of failures) console.error(`  • ${f}`);
    process.exit(1);
  }
  console.log("\nPASSED — no issues found.");
  if (WANT_SHOTS && !STATIC_ONLY) console.log(`Screenshots written to ${SHOT_DIR}/`);
  process.exit(0);
}

// --- what a crawler is served: one set of checks, two sources ----------------

const SEO_LIMITS = { titleMax: 60, descMin: 120, descMax: 160 };

/** The schema.org types each kind of page must describe itself with. */
const EXPECTED_TYPES = {
  home: ["WebSite", "ProfilePage", "Person"],
  service: ["WebSite", "Person", "BreadcrumbList", "Service", "FAQPage"],
  "case-studies": ["WebSite", "Person", "BreadcrumbList", "CollectionPage", "ItemList"],
  study: ["WebSite", "Person", "BreadcrumbList", "Article"],
  blog: ["WebSite", "Person", "BreadcrumbList", "Blog"],
  article: ["WebSite", "Person", "BreadcrumbList", "BlogPosting"]
};

const squash = (s) => s.replace(/\s+/g, " ").trim();

const decode = (s) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

/** Attributes of every <tag ...> in a piece of HTML, as plain objects. */
function parseTags(html, tag) {
  const out = [];
  for (const m of html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, "gi"))) {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) {
      attrs[a[1].toLowerCase()] = decode(a[2] ?? "");
    }
    out.push(attrs);
  }
  return out;
}

const headOf = (html) => html.slice(0, Math.max(0, html.indexOf("</head>")));

/** The text a reader (or a crawler that ignores markup) gets from a page. */
function textOf(html) {
  const body = html.slice(Math.max(0, html.indexOf("<body")));
  return squash(
    decode(
      body
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
    )
  );
}

/** Head tags of a prerendered file, in the shape COLLECT_HEAD returns. */
function readHead(html) {
  const head = headOf(html);
  const metas = parseTags(head, "meta");
  const links = parseTags(head, "link");
  const meta = (key, value) => metas.find((m) => m[key] === value)?.content ?? null;
  return {
    title: decode(head.match(/<title>([^<]*)<\/title>/i)?.[1] ?? ""),
    description: meta("name", "description"),
    robots: meta("name", "robots"),
    canonical: links.find((l) => l.rel === "canonical")?.href ?? null,
    ogTitle: meta("property", "og:title"),
    ogImage: meta("property", "og:image"),
    ogUrl: meta("property", "og:url"),
    ogType: meta("property", "og:type"),
    ogSiteName: meta("property", "og:site_name"),
    twitterCard: meta("name", "twitter:card"),
    jsonLd: [
      ...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)
    ].map((m) => m[1])
  };
}

/**
 * Structured data has to be valid, complete for the kind of page, internally
 * consistent, and about what the page visibly says. The last one is the rule
 * search engines enforce: marking up text a reader cannot see is treated as
 * spam, and it is exactly what happens if the questions are ever moved into a
 * collapsed accordion that leaves the answers out of the markup.
 */
function checkStructuredData(where, blocks, page, url, text) {
  const graphs = [];
  for (const raw of blocks) {
    try {
      graphs.push(JSON.parse(raw));
    } catch {
      note(`${where}: malformed JSON-LD`);
    }
  }
  const nodes = graphs.flatMap((g) => g["@graph"] ?? [g]);
  if (!nodes.length) {
    note(`${where}: no structured data`);
    return;
  }

  const typesOf = (n) => [n["@type"]].flat().filter(Boolean);
  const types = new Set(nodes.flatMap(typesOf));
  for (const t of EXPECTED_TYPES[page.kind] ?? []) {
    if (!types.has(t)) note(`${where}: structured data has no ${t}`);
  }

  // { "@id": "..." } on its own is a reference. A crawler reads one page at a
  // time, so whatever it points at has to be defined on this page too.
  const defined = new Set();
  const referenced = new Set();
  const walk = (value) => {
    if (Array.isArray(value)) return value.forEach(walk);
    if (!value || typeof value !== "object") return;
    const keys = Object.keys(value);
    if (value["@id"]) (keys.length === 1 ? referenced : defined).add(value["@id"]);
    for (const k of keys) walk(value[k]);
  };
  nodes.forEach(walk);
  for (const id of referenced) {
    if (!defined.has(id)) note(`${where}: structured data refers to ${id}, which this page does not define`);
  }

  const byType = (t) => nodes.find((n) => typesOf(n).includes(t));
  const visible = (s) => text.includes(squash(String(s)));

  const person = byType("Person");
  if (person && !person.name) note(`${where}: the Person has no name`);

  const profilePage = byType("ProfilePage");
  if (profilePage && (!person || profilePage.mainEntity?.["@id"] !== person["@id"])) {
    note(`${where}: the ProfilePage's mainEntity is not the Person`);
  }

  const article = byType("Article") ?? byType("BlogPosting");
  if (article) {
    for (const key of ["headline", "image", "datePublished", "dateModified", "author"]) {
      if (!article[key]) note(`${where}: the Article has no ${key}`);
    }
    if (article.headline && !visible(article.headline)) {
      note(`${where}: the Article headline "${article.headline}" is not in the page's text`);
    }
  }

  const faq = byType("FAQPage");
  if (faq) {
    const questions = [faq.mainEntity].flat().filter(Boolean);
    if (!questions.length) note(`${where}: the FAQPage lists no questions`);
    for (const q of questions) {
      const answer = q.acceptedAnswer?.text;
      if (!q.name || !answer) {
        note(`${where}: an FAQ entry is missing its question or its answer`);
      } else if (!visible(q.name) || !visible(answer)) {
        note(`${where}: FAQ "${q.name.slice(0, 60)}" is in the structured data but not in the page's text`);
      }
    }
  }

  const list = byType("ItemList");
  if (list) {
    const items = [list.itemListElement].flat().filter(Boolean);
    if (!items.length || items.length !== list.numberOfItems)
      note(`${where}: the ItemList says it has ${list.numberOfItems} items and lists ${items.length}`);
    for (const item of items) {
      if (!item.name || !visible(item.name)) note(`${where}: the ItemList names "${item.name}", which is not in the page's text`);
    }
  }

  const crumbs = byType("BreadcrumbList");
  if (crumbs) {
    const items = [crumbs.itemListElement].flat().filter(Boolean);
    items.forEach((item, i) => {
      if (item.position !== i + 1 || !item.name || !item.item) {
        note(`${where}: breadcrumb item ${i + 1} is incomplete or out of order`);
      }
    });
    if (!items.length || items[items.length - 1].item !== url) {
      note(`${where}: the breadcrumb trail does not end at this page`);
    }
  }

  // A region named only in the markup is a claim the page itself never makes.
  const regions = new Set();
  const collect = (value) => {
    if (Array.isArray(value)) return value.forEach(collect);
    if (!value || typeof value !== "object") return;
    for (const [key, inner] of Object.entries(value)) {
      if (key === "areaServed") [inner].flat().forEach((r) => typeof r === "string" && regions.add(r));
      else collect(inner);
    }
  };
  nodes.forEach(collect);
  for (const region of regions) {
    if (!visible(region)) {
      note(`${where}: structured data names "${region}" as an area served, but the page's text does not`);
    }
  }
}

/**
 * Everything in <head> that decides whether, and how, a page is indexed and
 * previewed. `text` is the page's visible text, for the structured-data check.
 */
function checkHead(where, head, page, text) {
  if (!head.title) note(`${where}: empty <title>`);
  else if (head.title.length > SEO_LIMITS.titleMax)
    note(`${where}: title ${head.title.length} chars (max ${SEO_LIMITS.titleMax}, truncates in results)`);

  // The not-found page must keep itself out of every index, and must not
  // carry anything that belongs to a real page.
  if (page.kind === "notfound") {
    if (!/\bnoindex\b/.test(head.robots ?? "")) note(`${where}: the not-found page is not marked noindex`);
    if (head.canonical) note(`${where}: the not-found page has a canonical link (${head.canonical})`);
    if (head.ogUrl) note(`${where}: the not-found page has an og:url (${head.ogUrl})`);
    if (head.jsonLd.length) note(`${where}: the not-found page carries structured data`);
    return;
  }

  if (!head.description) note(`${where}: no meta description`);
  else if (head.description.length > SEO_LIMITS.descMax)
    note(`${where}: description ${head.description.length} chars (max ${SEO_LIMITS.descMax}, truncates)`);
  else if (head.description.length < SEO_LIMITS.descMin)
    note(`${where}: description ${head.description.length} chars (min ${SEO_LIMITS.descMin}, wastes the slot)`);

  if (!head.robots) note(`${where}: no robots meta tag`);
  else if (page.noindex) {
    // A page with nothing on it yet (routes.mjs). Indexed, it would be a thin
    // page that answers no search.
    if (!/\bnoindex\b/.test(head.robots))
      note(`${where}: is empty and must be marked noindex, but robots is "${head.robots}"`);
  } else if (/\b(noindex|none)\b/.test(head.robots))
    note(`${where}: robots is "${head.robots}", so the page will drop out of search`);

  const url = SITE_URL + page.path;
  if (!head.canonical) note(`${where}: no canonical link`);
  else if (head.canonical !== url) note(`${where}: canonical is ${head.canonical}, expected ${url}`);

  if (!head.ogTitle || !head.ogImage || !head.ogUrl)
    note(`${where}: incomplete Open Graph tags (link previews will be blank)`);
  else if (head.ogUrl !== url) note(`${where}: og:url is ${head.ogUrl}, expected ${url}`);
  if (!head.ogType) note(`${where}: no og:type`);
  if (!head.ogSiteName) note(`${where}: no og:site_name`);
  if (head.twitterCard === "summary_large_image" && !head.ogImage)
    note(`${where}: twitter:card promises a large image but none is set`);

  checkStructuredData(where, head.jsonLd, page, url, text);
}

// --- checks on the files in dist/ ---------------------------------------------

const read = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
};

/** Every file under a folder, as paths from the project root. */
const filesIn = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? filesIn(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]
      )
    : [];

/**
 * Does this address, exactly as written, lead to a page or a file? The host
 * answers "/blog" too, but with a redirect to "/blog/", so a page's address
 * without its closing slash does not count.
 */
const isServed = (path) =>
  ROUTES.includes(path) || statSync(join("dist", path), { throwIfNoEntry: false })?.isFile() === true;

const isIsoDate = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) &&
  new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

// "Not in the future", with a day of slack: the dates are written in the
// owner's local time, which runs ahead of the UTC clock this compares against.
const LATEST_DATE = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/**
 * The dates in the content feed the sitemap, the structured data and the
 * "Updated" line on each page. A wrong one is published in all three places.
 */
function checkContentDates() {
  const entries = [
    ["the home page (profile.updated)", profile.updated, profile.updated],
    ...services.map((s) => [`service "${s.slug}"`, s.published, s.updated]),
    ...studies.map((p) => [`case study "${p.slug}"`, p.study.published, p.study.updated]),
    ...posts.map((p) => [`article "${p.slug}"`, p.published, p.updated]),
    ["the case studies page", pages.caseStudies.updated, pages.caseStudies.updated],
    ["the blog page", pages.blog.updated, pages.blog.updated]
  ];
  for (const [what, published, updated] of entries) {
    for (const [field, value] of [["published", published], ["updated", updated]]) {
      if (!isIsoDate(value)) note(`${what}: ${field} date "${value}" is not a real YYYY-MM-DD date`);
      else if (value > LATEST_DATE) note(`${what}: ${field} date ${value} is in the future`);
    }
    if (isIsoDate(published) && isIsoDate(updated) && updated < published) {
      note(`${what}: updated (${updated}) is earlier than published (${published})`);
    }
  }
}

/** Lower-case words with the punctuation taken off, for comparing wording. */
const wordsOf = (text) =>
  text
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
    .filter(Boolean);

/** How many words in a row two passages may share before it counts as repeating. */
const SHARED_RUN = 8;

/**
 * Words that say nothing about the work. No page here needs one, and a page
 * that collects them reads as written by nobody in particular. Kept to the
 * ones with no honest technical use, so the check never argues with a
 * sentence that means something.
 */
const STOCK_PHRASES = [
  /cutting[- ]edge/i,
  /state[- ]of[- ]the[- ]art/i,
  /game[- ]chang/i,
  /\bseamless/i,
  /\bleverag/i,
  /\bunlock/i,
  /\brevolutioni[sz]/i,
  /world[- ]class/i,
  /best[- ]in[- ]class/i,
  /next[- ]generation/i,
  /in today's/i,
  /fast[- ]paced/i,
  /ever[- ](evolving|changing)/i,
  /\bdelve/i,
  /harness the power/i,
  /look no further/i,
  /to the next level/i,
  /tailored solution/i,
  /\bempower/i,
  /\bsupercharg/i,
  /\bsynerg/i,
  /\bholistic/i,
  /\bpassionate/i
];

/** The passages in one block of an article (src/data/posts.ts), links as plain words. */
const articleText = (block) => {
  const passages =
    typeof block === "string" ? [block] : (block.attempts?.flatMap((a) => [a.what, a.result]) ?? [block.quote, block.source, block.caption]);
  return passages.filter(Boolean).map((text) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
};

/**
 * The copy must not repeat itself.
 *
 * A sentence that turns up on two pages is boilerplate to a reader and
 * duplicate content to a search engine, and a set of pages that share their
 * paragraphs is what a "scaled content" filter is built to find. So every
 * passage is compared with every other: the opening, sections, deliverables
 * and answers of each service, each case study, each article, and the text of
 * the home page and the two index pages.
 * A project's one-line summary counts too, because it is printed wherever the
 * project is listed. The fix is to say the thing once and link, not to reword
 * it.
 */
function checkCopy() {
  const units = [];
  const unit = (group, where, text, teaser = false) =>
    units.push({ group, where, teaser, words: wordsOf(text) });
  // Everything a reader sees, for the stock-phrase check.
  const prose = [];
  const say = (where, ...texts) => texts.filter(Boolean).forEach((text) => prose.push({ where, text }));
  // Every question, and the page that asks it.
  const questions = [];

  for (const s of services) {
    const group = `service:${s.slug}`;
    const at = (part) => `service "${s.slug}" (${part})`;
    unit(group, at("opening"), s.lead);
    say(at("titles"), s.title, s.metaTitle, s.metaDescription);
    say(at("opening"), s.lead);
    for (const section of s.sections) {
      say(at(section.heading), section.heading);
      for (const paragraph of section.body) {
        unit(group, at(section.heading), paragraph);
        say(at(section.heading), paragraph);
      }
    }
    for (const item of s.deliverables) {
      unit(group, at("what you get"), item);
      say(at("what you get"), item);
    }
    for (const faq of s.faqs) {
      unit(group, at(`"${faq.q}"`), faq.a);
      say(at(`"${faq.q}"`), faq.q, faq.a);
      questions.push({ where: `service "${s.slug}"`, q: faq.q });
    }
  }

  for (const p of projects) {
    const group = `project:${p.slug}`;
    // A teaser may quote the study it leads to; nothing else may quote it.
    unit(group, `project "${p.slug}" (summary)`, p.summary, true);
    say(`project "${p.slug}"`, p.title, p.summary);
    if (!p.study) continue;
    const at = (part) => `case study "${p.slug}" (${part})`;
    unit(group, at("opening"), p.study.plain);
    say(at("titles"), p.study.metaTitle, p.study.metaDescription, p.study.plain, p.study.caveat);
    for (const section of p.study.sections) {
      say(at(section.heading), section.heading);
      for (const paragraph of section.body) {
        unit(group, at(section.heading), paragraph);
        say(at(section.heading), paragraph);
      }
    }
    if (p.study.caveat) unit(group, at("scope and limits"), p.study.caveat);
  }

  for (const p of posts) {
    const group = `article:${p.slug}`;
    const at = (part) => `article "${p.slug}" (${part})`;
    unit(group, at("opening"), p.summary);
    say(at("titles"), p.title, p.metaTitle, p.metaDescription, p.summary);
    for (const section of p.sections) {
      say(at(section.heading), section.heading);
      for (const passage of section.body.flatMap(articleText)) {
        unit(group, at(section.heading), passage);
        say(at(section.heading), passage);
      }
    }
  }

  for (const [name, page] of Object.entries(pages)) {
    say(`page "${name}" (titles)`, page.title, page.metaTitle, page.metaDescription);
    if (page.lead) {
      unit("pages", `page "${name}" (opening)`, page.lead);
      say(`page "${name}" (opening)`, page.lead);
    }
    for (const topic of page.topics ?? []) {
      unit("pages", `page "${name}" (${topic.name})`, topic.text);
      say(`page "${name}" (${topic.name})`, topic.name, topic.text);
    }
  }

  for (const faq of homeFaqs) {
    unit("home", `home page ("${faq.q}")`, faq.a);
    say(`home page ("${faq.q}")`, faq.q, faq.a);
    questions.push({ where: "the home page", q: faq.q });
  }
  for (const o of offerings) {
    unit("home", `home page ("${o.area}")`, o.text);
    say(`home page ("${o.area}")`, o.area, o.unit, o.text);
  }
  say("profile", profile.statement, profile.summary);

  // Shared wording. Each pair of passages is reported once, with the whole
  // run they have in common.
  const firstSeen = new Map();
  const reported = new Set();
  units.forEach((b, bi) => {
    for (let at = 0; at + SHARED_RUN <= b.words.length; at++) {
      const run = b.words.slice(at, at + SHARED_RUN).join(" ");
      const hit = firstSeen.get(run);
      if (!hit) {
        firstSeen.set(run, { index: bi, at });
        continue;
      }
      const a = units[hit.index];
      if (hit.index === bi || reported.has(`${hit.index}|${bi}`)) continue;
      if ((a.teaser || b.teaser) && a.group === b.group) continue;
      reported.add(`${hit.index}|${bi}`);
      let length = SHARED_RUN;
      while (a.words[hit.at + length] !== undefined && a.words[hit.at + length] === b.words[at + length]) length++;
      note(`copy: ${a.where} and ${b.where} both say "${b.words.slice(at, at + length).join(" ")}"`);
    }
  });

  const asked = new Map();
  for (const { where, q } of questions) {
    const key = wordsOf(q).join(" ");
    if (asked.has(key)) note(`copy: the question "${q}" is asked on ${asked.get(key)} and again on ${where}`);
    else asked.set(key, where);
  }

  for (const { where, text } of prose) {
    const hit = STOCK_PHRASES.map((re) => text.match(re)).find(Boolean);
    if (hit) note(`copy: ${where} uses the stock phrase "${hit[0]}"`);
  }

  console.log(`  checked ${units.length} passages of copy for repeated wording and stock phrases`);
}

/**
 * The site's address is written in one file. Every canonical link, sitemap
 * entry and link preview is built from it, so a second copy anywhere is a
 * place that keeps pointing at the old domain after a move.
 */
function checkSiteAddress() {
  const home = "src/data/profile.ts";
  if (!/^https:\/\/[a-z0-9.-]+$/.test(SITE_URL)) {
    note(`${home}: site.url is "${SITE_URL}"; it must be https://<domain> with no path and no trailing slash`);
    return;
  }
  const host = new URL(SITE_URL).hostname;
  const isText = /\.(ts|tsx|js|mjs|json|html|css|toml|txt|xml|sh|svg|md|webmanifest)$/;
  const files = ["index.html", "netlify.toml", "README.md", ...["src", "scripts", "public"].flatMap(filesIn)];
  for (const file of files) {
    if (file === home || !isText.test(file)) continue;
    if ((read(file) ?? "").includes(host)) {
      note(`${file}: contains the site's address (${host}). It is written once, in ${home}; read it from there`);
    }
  }
}

/** Width and height of a JPEG, read from its start-of-frame header. */
function jpegSize(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    // SOF0-SOF15 carry the frame size; C4, C8 and CC share the range but do not.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

/** A link-preview image must exist, and be the size every page declares. */
function checkCardImage(url) {
  if (!url.startsWith(`${SITE_URL}/`)) {
    note(`link preview: ${url} is not on ${SITE_URL}`);
    return;
  }
  const file = join("dist", url.slice(SITE_URL.length));
  if (!existsSync(file)) {
    note(`link preview: ${url} is not in the build (${file} missing)`);
    return;
  }
  const size = jpegSize(readFileSync(file));
  if (!size) note(`link preview: ${file} is not a JPEG (several platforms reject other formats)`);
  else if (size.width !== 1200 || size.height !== 630)
    note(`link preview: ${file} is ${size.width}x${size.height}, but every page declares 1200x630`);
}

/** sitemap.xml, robots.txt, llms.txt, and the absence of a history fallback. */
function checkSiteFiles() {
  // The sitemap lists exactly the pages to index: nothing missing, nothing extra.
  const sitemap = read("dist/sitemap.xml");
  if (sitemap === null) {
    note("sitemap.xml: missing from the build");
  } else {
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expected = ROUTE_LIST.filter((r) => !r.noindex).map((r) => SITE_URL + r.path);
    for (const url of expected) if (!locs.includes(url)) note(`sitemap.xml: ${url} is missing`);
    for (const url of locs) if (!expected.includes(url)) note(`sitemap.xml: lists ${url}, which is not a page to index`);
    if (new Set(locs).size !== locs.length) note("sitemap.xml: lists a URL more than once");

    const lastmods = [...sitemap.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
    if (lastmods.length !== locs.length) note("sitemap.xml: not every URL has a <lastmod>");
    for (const date of lastmods) {
      if (!isIsoDate(date)) note(`sitemap.xml: <lastmod> "${date}" is not a real YYYY-MM-DD date`);
      else if (date > LATEST_DATE) note(`sitemap.xml: <lastmod> ${date} is in the future`);
    }
  }

  const robots = read("dist/robots.txt");
  if (robots === null) {
    note("robots.txt: missing from the build");
  } else {
    if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`))
      note("robots.txt: no Sitemap line pointing at this site's sitemap");
    // "Disallow: /" with nothing after the slash shuts out whoever it applies
    // to. There is no crawler this site wants to shut out.
    if (/^\s*Disallow:\s*\/\s*$/im.test(robots))
      note('robots.txt: a "Disallow: /" rule blocks crawlers from the whole site');
  }

  // llms.txt may only point at pages that exist.
  const llms = read("dist/llms.txt");
  if (llms === null) {
    note("llms.txt: missing from the build");
  } else {
    for (const m of llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
      if (!m[1].startsWith(SITE_URL)) continue;
      const path = m[1].slice(SITE_URL.length).split("#")[0] || "/";
      if (!isServed(path))
        note(`llms.txt: links to ${m[1]}, which is neither a route nor a file in the build`);
    }
  }
  if (!existsSync("dist/llms-full.txt")) note("llms-full.txt: missing from the build");

  // A "/* /index.html 200" rewrite answers every unknown URL with the home
  // page and a 200: a soft 404. Every real page is a file, so nothing needs it.
  const rewrite = /^\s*\/\*\s+\/(index\.html)?\s+200\b/m;
  for (const file of ["public/_redirects", "dist/_redirects"]) {
    if (rewrite.test(read(file) ?? ""))
      note(`${file}: the "/* /index.html 200" rewrite turns every unknown URL into a soft 404`);
  }
  // The host's own address must lead to the real one, or the site exists twice.
  if (site.hostAddress && site.hostAddress !== SITE_URL) {
    const rule = `${site.hostAddress}/* ${SITE_URL}/:splat 301!`;
    if (!(read("dist/_redirects") ?? "").split(/\r?\n/).includes(rule))
      note(`dist/_redirects: no permanent redirect from ${site.hostAddress} to ${SITE_URL}`);
  }
  const toml = read("netlify.toml") ?? "";
  for (const block of toml.split(/^\s*\[\[redirects\]\]\s*$/m).slice(1)) {
    const rule = block.split(/^\s*\[/m)[0];
    if (/^\s*from\s*=\s*"\/\*"/m.test(rule) && /^\s*status\s*=\s*200\b/m.test(rule))
      note('netlify.toml: a "/*" rewrite with status 200 turns every unknown URL into a soft 404');
  }

  // Fonts are served from this site. A stylesheet that goes back to Google's
  // font service adds a render-blocking request to another origin, and hands
  // every visitor's IP address to a third party.
  const cssDir = "dist/assets";
  for (const name of existsSync(cssDir) ? readdirSync(cssDir) : []) {
    if (name.endsWith(".css") && /fonts\.(googleapis|gstatic)\.com/.test(read(join(cssDir, name)) ?? ""))
      note(`${cssDir}/${name}: loads fonts from Google's font service`);
  }

  console.log("  checked sitemap.xml, robots.txt, llms.txt and the host configuration");
}

/**
 * Pages that moved (scripts/moves.mjs). Each old address must answer with one
 * permanent redirect, straight to the page, on this domain and on the host's
 * own; and nothing in the build may still use it. A move without this loses
 * whatever standing the old address had, and breaks every link to it.
 */
function checkMoves() {
  const rules = (read("dist/_redirects") ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts.length >= 3 && !parts[0].startsWith("#"));

  // What the host would answer. It takes the first rule that matches, applies a
  // rule with no host in front to every host, and ignores a closing slash.
  const bare = (path) => (path.length > 1 ? path.replace(/\/$/, "") : path);
  const answer = (origin, path) => {
    for (const [from, to, status] of rules) {
      const pattern = from.startsWith("/") ? from : from.startsWith(`${origin}/`) ? from.slice(origin.length) : null;
      if (pattern === null) continue;
      if (pattern.endsWith("/*") && path.startsWith(pattern.slice(0, -1)))
        return { status, to: new URL(to.replace(":splat", path.slice(pattern.length - 1)), origin).href };
      if (bare(pattern) === bare(path)) return { status, to: new URL(to, origin).href };
    }
    return null;
  };

  const origins = site.hostAddress ? [SITE_URL, site.hostAddress] : [SITE_URL];
  for (const [from, to] of MOVED) {
    if (!ROUTES.includes(to)) note(`moves: ${from} leads to ${to}, which is not a page`);
    if (ROUTES.some((r) => bare(r) === bare(from))) note(`moves: ${from} is listed as moved, but is still a page`);
    for (const origin of origins) {
      for (const path of [from, `${from}/`]) {
        const hit = answer(origin, path);
        if (!hit) note(`moves: ${origin}${path} has no redirect`);
        else if (!/^301!?$/.test(hit.status) || hit.to !== SITE_URL + to)
          note(`moves: ${origin}${path} gets a ${hit.status} to ${hit.to}, expected a 301 straight to ${SITE_URL}${to}`);
      }
    }
  }

  const isText = /\.(html|xml|txt|js|css|json|webmanifest)$/;
  for (const file of filesIn("dist")) {
    if (!isText.test(file)) continue;
    const text = read(file) ?? "";
    for (const [from] of MOVED) {
      if (new RegExp(`${from}(?![\\w-])`).test(text)) note(`${file}: still uses ${from}, which has moved`);
    }
  }

  console.log(`  checked redirects for ${MOVED.length} pages that moved`);
}

/**
 * The prerendered HTML, read straight off disk. This is what any crawler that
 * does not execute JavaScript is served, which includes most AI crawlers. If
 * it regresses, every per-page title, description and JSON-LD block becomes
 * invisible to them - which is the whole reason they exist.
 */
function checkPrerendered() {
  const inbound = new Map(ROUTES.map((r) => [r, new Set()]));
  const images = new Set();

  for (const page of ALL_PAGES) {
    const route = page.path;
    const file = join("dist", fileFor(route));
    const html = read(file);
    if (html === null) {
      note(`${route}: not prerendered (${file} missing)`);
      continue;
    }

    // An unrendered shell is the empty root div and nothing else.
    if (/<div id="root">\s*<\/div>/.test(html)) {
      note(`${route}: prerendered file contains an empty root div`);
    }
    if (!/<h1[\s>]/.test(html)) {
      note(`${route}: prerendered HTML has no <h1>`);
    }
    const text = textOf(html);
    const words = text.split(" ").filter(Boolean).length;
    if (page.kind !== "notfound" && words < 120) {
      note(`${route}: prerendered HTML has only ${words} words of text`);
    }
    // A baked-in theme class flashes the wrong colours for the opposite preference.
    if (/<html[^>]*class="[^"]*(light|dark)/.test(html.slice(0, 600))) {
      note(`${route}: a theme class is baked into the prerendered <html>`);
    }

    // Nothing a page needs comes from another site: no script, stylesheet,
    // font, image or frame. Each one is a request that can block or slow the
    // first paint, and it hands the visitor's IP address to a third party,
    // which in the EU is a question of consent. (Visit counting, if switched
    // on, is added by script on the live address only: src/lib/analytics.ts.)
    const loaded = [
      ...parseTags(html, "script").map((t) => t.src),
      ...parseTags(html, "img").map((t) => t.src),
      ...parseTags(html, "iframe").map((t) => t.src),
      ...parseTags(html, "link")
        .filter((l) => /\b(stylesheet|preload|modulepreload|preconnect|dns-prefetch|icon)\b/.test(l.rel ?? ""))
        .map((l) => l.href)
    ].filter((u) => u && /^(https?:)?\/\//.test(u) && !u.startsWith(`${SITE_URL}/`));
    for (const url of new Set(loaded)) note(`${route}: loads ${url} from another site`);

    // Without a preload the browser only finds the font files after it has
    // downloaded and parsed the stylesheet, and the first paint is in a
    // fallback font that then swaps.
    const preloads = parseTags(headOf(html), "link").filter((l) => l.rel === "preload" && l.as === "font");
    if (!preloads.length) note(`${route}: no font is preloaded`);
    for (const l of preloads) {
      if (!existsSync(join("dist", l.href))) note(`${route}: preloads ${l.href}, which is not in the build`);
    }

    const head = readHead(html);
    checkHead(`${route} (static HTML)`, head, page, text);
    if (head.ogImage) images.add(head.ogImage);

    for (const a of parseTags(html, "a")) {
      if (!a.href || !a.href.startsWith("/") || a.href.startsWith("//")) continue;
      const target = a.href.split("#")[0] || "/";
      if (!isServed(target))
        note(`${route}: links to ${target}, which is no page's address (moved, mistyped, or without its closing slash)`);
      if (target !== route) inbound.get(target)?.add(route);
    }

    // The same for every full address of this site: canonical link, og:url,
    // preview image, and each one inside the structured data.
    const own = html.split(`"${SITE_URL}`).slice(1).map((rest) => rest.split('"')[0].split("#")[0] || "/");
    for (const target of new Set(own)) {
      if (!isServed(target)) note(`${route}: names ${SITE_URL}${target} in its markup, which is no page or file`);
    }
  }

  // A page nothing links to is found only through the sitemap, is crawled
  // rarely, and inherits no standing from the rest of the site.
  for (const [route, from] of inbound) {
    if (route !== "/" && from.size === 0) note(`${route}: no other page links to it (an orphan)`);
  }

  for (const url of images) checkCardImage(url);

  console.log(`  checked prerendered HTML for ${ALL_PAGES.length} pages`);
}

/** Status codes and headers: only a real host can get these wrong. */
async function checkHost() {
  const get = (path) => fetch(BASE + path, { redirect: "manual" });

  const unknown = await get("/audit-no-such-page");
  if (unknown.status !== 404)
    note(`host: an unknown URL answers ${unknown.status}, not 404 (a soft 404)`);

  for (const route of ROUTES) {
    const res = await get(route);
    const location = res.headers.get("location");
    if (res.status !== 200)
      note(`host: ${route} answers ${res.status}${location ? ` (redirects to ${location})` : ""}, expected a plain 200`);
    // Deploy previews are marked noindex on purpose (scripts/netlify-build.sh).
    // On the production address that header would take the site out of search.
    if (BASE === SITE_URL && /noindex/i.test(res.headers.get("x-robots-tag") ?? ""))
      note(`host: ${route} is served with "X-Robots-Tag: noindex"`);
  }

  for (const [from, to] of MOVED) {
    for (const path of [from, `${from}/`]) {
      const res = await get(path);
      const location = res.headers.get("location");
      if (res.status !== 301 || !location || new URL(location, BASE).pathname !== to)
        note(`host: ${path} answers ${res.status}${location ? ` to ${location}` : ""}, expected a 301 to ${to}`);
    }
  }

  for (const file of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt"]) {
    const res = await get(file);
    if (res.status !== 200) note(`host: ${file} answers ${res.status}`);
  }

  console.log("  checked status codes and headers on the host");
}

// --- run --------------------------------------------------------------------

console.log(`Auditing ${EXTERNAL_URL ? BASE : "dist/"}\n`);

if (!EXTERNAL_URL) {
  if (!existsSync("dist/index.html")) {
    console.error("dist/index.html is missing. Run `npm run build` first.");
    process.exit(1);
  }
  checkContentDates();
  checkCopy();
  checkSiteAddress();
  checkSiteFiles();
  checkMoves();
  checkPrerendered();
}

if (STATIC_ONLY) finish();

// Titles, descriptions and canonicals must be unique across routes; duplicates
// are the default failure of a client-rendered SPA and cost ranking.
const seoSeen = { titles: new Set(), descriptions: new Set(), canonicals: new Set() };

let preview = null;
let chrome = null;
const cleanup = () => {
  try { chrome?.kill(); } catch {}
  try { preview?.kill(); } catch {}
};
process.on("exit", cleanup);
process.on("SIGINT", () => { cleanup(); process.exit(130); });

if (!EXTERNAL_URL) {
  // Invoke vite's entry through this Node binary rather than `npx ... shell:true`,
  // which Node flags as a deprecation because args are concatenated unescaped.
  preview = spawn(
    process.execPath,
    ["node_modules/vite/bin/vite.js", "preview", "--port", "4173", "--strictPort"],
    { stdio: "ignore" }
  );
  if (!(await waitForHttp(BASE))) {
    console.error("vite preview did not come up. Run `npm run build` first.");
    process.exit(1);
  }
} else if (!(await waitForHttp(BASE, 4))) {
  console.error(`Nothing is serving ${BASE}.`);
  process.exit(1);
}

if (LIVE) await checkHost();

chrome = spawn(
  findChrome(),
  [
    "--headless=new",
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${process.cwd()}/.audit/chrome`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    "--hide-scrollbars",
    "about:blank"
  ],
  { stdio: "ignore" }
);

if (!(await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`))) {
  console.error("Chrome did not expose a debugging port.");
  process.exit(1);
}

const version = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json();
const { send, onEvent } = await connect(version.webSocketDebuggerUrl);
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });

await send("Page.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);

let consoleMessages = [];
onEvent((msg) => {
  if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
    consoleMessages.push(
      `${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(" ")}`
    );
  }
  if (msg.method === "Runtime.exceptionThrown") {
    consoleMessages.push(`exception: ${msg.params.exceptionDetails.text}`);
  }
});

const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};

const setViewport = (v) =>
  send("Emulation.setDeviceMetricsOverride",
    { width: v.width, height: v.height, deviceScaleFactor: 1, mobile: v.mobile }, sessionId);

const setTheme = (value) =>
  send("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-color-scheme", value }] }, sessionId);

async function visit(route) {
  await send("Page.navigate", { url: BASE + route }, sessionId);
  await sleep(1600);
}

if (WANT_SHOTS && !existsSync(SHOT_DIR)) mkdirSync(SHOT_DIR, { recursive: true });

async function screenshot(name) {
  if (!WANT_SHOTS) return;
  const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
  writeFileSync(`${SHOT_DIR}/${name}.png`, Buffer.from(data, "base64"));
}

// Filled per route, then used to check "/<path>#<id>" links once every route's
// ids are known. Keyed by route + href so a header link is reported once per
// page rather than once per theme and viewport.
const idsByRoute = new Map();
const hashLinks = new Map();

for (const page of PAGES) {
  const route = page.path;
  for (const theme of ["light", "dark"]) {
    for (const view of VIEWPORTS) {
      const label = `${route} ${theme} ${view.name}`;
      await setViewport(view);
      await setTheme(theme);
      consoleMessages = [];

      // Clear any persisted theme, or a previous toggle click leaks into this
      // run and the "dark" pass silently renders light.
      await visit(route);
      await evaluate("try { localStorage.removeItem('theme') } catch {}");
      await visit(route);

      const rows = await evaluate(COLLECT_TEXT);
      for (const row of rows) {
        const ratio = contrast(flatten(row.color, row.backdrop), row.backdrop);
        const large = row.size >= 24 || (row.size >= 18.66 && row.weight >= 700);
        const required = large ? 3 : 4.5;
        if (ratio < required) {
          note(`${label}: contrast ${ratio}:1 (needs ${required}) on ${row.where} — "${row.sample}"`);
        }
      }

      const anchors = await evaluate(COLLECT_ANCHORS);
      for (const b of anchors.broken) {
        note(`${label}: link "${b.text}" points at ${b.href}, which has no target on this page`);
      }
      for (const href of anchors.internal) {
        const path = href.split("#")[0];
        if (path && path !== "/" && !ROUTES.includes(path)) {
          note(`${label}: internal link ${href} is not a known route`);
        }
      }
      idsByRoute.set(route, new Set([...(idsByRoute.get(route) ?? []), ...anchors.ids]));
      for (const l of anchors.hashed) hashLinks.set(`${route} ${l.href}`, { route, ...l });

      const s = await evaluate(COLLECT_STRUCTURE);
      if (view.name === "desktop" && theme === "light") {
        // The same head checks the static HTML went through, now on the page
        // as a browser (or Googlebot, which renders) ends up with it.
        const head = await evaluate(COLLECT_HEAD);
        checkHead(route, head, page, squash(head.text));

        if (page.kind !== "notfound") {
          if (seoSeen.titles.has(head.title)) note(`${route}: duplicate title "${head.title}"`);
          seoSeen.titles.add(head.title);
          if (head.description && seoSeen.descriptions.has(head.description))
            note(`${route}: duplicate meta description`);
          if (head.description) seoSeen.descriptions.add(head.description);
          if (seoSeen.canonicals.has(head.canonical)) note(`${route}: duplicate canonical ${head.canonical}`);
          seoSeen.canonicals.add(head.canonical);
        }

        if (s.h1Count !== 1) note(`${route}: ${s.h1Count} <h1> elements (expected exactly 1)`);
        if (s.headingSkips.length) note(`${route}: heading level skips ${s.headingSkips.join(", ")}`);
        if (!s.hasMain) note(`${route}: no <main> landmark`);
        if (s.sectionsWithoutId) note(`${route}: ${s.sectionsWithoutId} <section>(s) without an id`);
        if (s.duplicateIds.length) note(`${route}: duplicate id(s) ${s.duplicateIds.join(", ")}`);
      }
      if (s.imgsMissingAlt) note(`${label}: ${s.imgsMissingAlt} image(s) without alt`);
      if (s.unlabelledLinks) note(`${label}: ${s.unlabelledLinks} link(s) with no accessible name`);
      if (s.unlabelledButtons) note(`${label}: ${s.unlabelledButtons} button(s) with no accessible name`);
      if (s.overflowsX) note(`${label}: horizontal overflow (${view.width}px viewport)`);

      for (const m of consoleMessages) note(`${label}: console ${m.slice(0, 160)}`);

      await screenshot(`${route === "/" ? "home" : route.replace(/\//g, "-")}-${theme}-${view.name}`);
      console.log(`  checked ${label}`);
    }
  }
}

// "/#home" on a page with no id="home" navigates (or scrolls) to nothing.
for (const { route, href, text } of hashLinks.values()) {
  const [path, id] = href.split("#");
  const ids = idsByRoute.get(path);
  if (ids && !ids.has(decodeURIComponent(id))) {
    note(`${route}: link "${text}" points at ${href}, which has no target on ${path}`);
  }
}

if (!only) {
  // An address that fits a route's pattern but names nothing ("/blog/typo/")
  // must end up as the not-found page, noindex and all. Locally it is served
  // the home page's HTML first, so this also proves that nothing of the home
  // page's head survives underneath.
  await setViewport(VIEWPORTS[0]);
  await setTheme("light");
  for (const path of ["/no-such-service/", "/case-studies/no-such-study/", "/blog/no-such-article/", "/no/such/page"]) {
    await visit(path);
    const head = await evaluate(COLLECT_HEAD);
    checkHead(`${path} (an address that does not exist)`, head, { path, kind: "notfound" }, "");
    const heading = await evaluate("document.querySelector('h1')?.textContent ?? ''");
    if (!/not found/i.test(heading)) note(`${path}: an address that does not exist did not render the not-found page`);
  }
  console.log("  checked addresses that do not exist");

  // The toggle must switch on the FIRST click for a visitor whose OS is dark.
  // Comparing `theme` instead of `resolvedTheme` makes that click a no-op.
  await setTheme("dark");
  await visit("/");
  await evaluate("try { localStorage.removeItem('theme') } catch {}");
  await visit("/");
  const before = await evaluate("document.documentElement.className");
  await evaluate(`document.querySelector('[aria-label^="Switch to"]')?.click()`);
  await sleep(500);
  const after = await evaluate("document.documentElement.className");
  if (!before.includes("dark")) note(`theme: dark OS did not render dark (got "${before}")`);
  if (before === after) note(`theme: first toggle click did nothing (stayed "${after}")`);
  console.log("  checked theme toggle");
}

cleanup();
finish();

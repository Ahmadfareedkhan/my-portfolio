/**
 * Writes dist/sitemap.xml and dist/robots.txt after a build.
 *
 * Runs as part of `npm run build` so neither can go stale relative to the
 * routes.
 *
 * Each <lastmod> is the date that page's content last changed, read from the
 * content itself (see routes.mjs). It is not the build time: Google only
 * trusts lastmod when it is consistently accurate, and a sitemap in which
 * every page "changed" on every deploy is exactly the kind it stops trusting.
 * <changefreq> and <priority> are left out because search engines ignore them.
 */

import { writeFileSync, existsSync } from "node:fs";
import { ROUTES, SITE_URL } from "./routes.mjs";
import { site } from "./content.mjs";

const OUT = "dist";
if (!existsSync(OUT)) {
  console.error("dist/ does not exist — run the build first.");
  process.exit(1);
}

const urls = ROUTES.map(
  (r) => `  <url>
    <loc>${SITE_URL}${r.path}</loc>
    <lastmod>${r.lastmod}</lastmod>
  </url>`
).join("\n");

writeFileSync(
  `${OUT}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
);

// Written here rather than kept in public/ so the Sitemap line can never point
// at a domain the routes module has moved away from.
//
// One open rule, on purpose. Everything on this site is meant to be found, by
// search engines and by AI assistants alike: the crawlers that build search
// indexes (Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot),
// the ones that fetch a page when a person asks about it (ChatGPT-User,
// Claude-User, Perplexity-User) and the ones that collect training data
// (GPTBot, ClaudeBot, Google-Extended, CCBot). Naming any of them in a group of
// its own would change nothing while everything is allowed, and a named group
// stops inheriting from "*", which is an easy way to block one by accident.
writeFileSync(
  `${OUT}/robots.txt`,
  `# Everything here is public and meant to be found and quoted,
# by search engines and by AI assistants.
User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`
);

// The host's own address serves the same pages. Send it to the real one for
// good ("!" makes the rule apply even where a file exists). Written here and
// not in netlify.toml so that the site's address stays in one place.
if (site.hostAddress && site.hostAddress !== SITE_URL) {
  writeFileSync(`${OUT}/_redirects`, `${site.hostAddress}/* ${SITE_URL}/:splat 301!\n`);
}

console.log(`sitemap.xml written with ${ROUTES.length} routes, robots.txt updated`);

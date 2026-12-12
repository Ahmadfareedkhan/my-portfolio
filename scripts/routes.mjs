/**
 * Every route the site serves, in one place.
 *
 * Imported by the audit, the sitemap generator, llms.txt and the prerenderer,
 * so a page cannot end up checked but unlisted, or listed but unchecked.
 *
 * The list is DERIVED from the content in src/data/ rather than written out
 * here. Adding a case study or a service to its data file is the whole job:
 * the route, its sitemap entry, its link-preview card and its audit all
 * follow. (This used to be a hand-kept list that had to be edited in step
 * with projects.ts, with the audit there to catch the times it was not.)
 */

import { profile, services, site, studies } from "./content.mjs";

/** The site's address. Written once, in src/data/profile.ts. */
export const SITE_URL = site.url;

const latest = (dates) => [...dates].sort().pop();

/**
 * `lastmod` is the date the page's substance last changed, taken from the
 * content, not the build time. A sitemap whose every date moves on every
 * deploy is one search engines learn to ignore.
 *
 * `card` is the page's link-preview image: the in-app address it is rendered
 * from at build time, and the file it is saved to under dist/.
 */
export const ROUTES = [
  {
    path: "/",
    kind: "home",
    // The home page lists every service and every study, so it changes when
    // any of them does.
    lastmod: latest([
      profile.updated,
      ...services.map((s) => s.updated),
      ...studies.map((p) => p.study.updated)
    ]),
    // Also the card of any page that has none of its own.
    card: { from: "/og/home", file: "og/home.jpg" }
  },
  ...services.map((s) => ({
    path: `/services/${s.slug}`,
    kind: "service",
    lastmod: s.updated,
    card: { from: `/og/services/${s.slug}`, file: `og/services-${s.slug}.jpg` }
  })),
  ...studies.map((p) => ({
    path: `/work/${p.slug}`,
    kind: "study",
    lastmod: p.study.updated,
    card: { from: `/og/work/${p.slug}`, file: `og/work-${p.slug}.jpg` }
  }))
];

export const paths = () => ROUTES.map((r) => r.path);

/**
 * The 404 page. Not a route anyone links to and not in the sitemap: it is
 * prerendered to dist/404.html, which Netlify serves, with a 404 status, for
 * any URL that matches no file. "/404" is just an address that no route
 * matches, which is what makes the app render its not-found page there.
 */
export const NOT_FOUND = { path: "/404", file: "404.html" };

/**
 * Where a route's prerendered HTML lives, relative to dist/.
 *
 * "/work/<slug>" is written as work/<slug>.html, not work/<slug>/index.html.
 * Netlify serves both at /work/<slug>, but a directory index gets a 301 to
 * /work/<slug>/ - so every link, the sitemap and each page's own canonical URL
 * would point at a redirect. A flat .html file is served with a plain 200.
 */
export const fileFor = (route) => {
  if (route === "/") return "index.html";
  if (route === NOT_FOUND.path) return NOT_FOUND.file;
  return `${route.slice(1)}.html`;
};

/**
 * Every route the site serves, in one place.
 *
 * Imported by the audit, the sitemap generator, llms.txt and the prerenderer,
 * so a page cannot end up checked but unlisted, or listed but unchecked.
 *
 * The list is DERIVED from the content in src/data/ rather than written out
 * here. Adding a case study, a service or an article to its data file is the
 * whole job: the route, its sitemap entry, its link-preview card and its audit
 * all follow. (This used to be a hand-kept list that had to be edited in step
 * with projects.ts, with the audit there to catch the times it was not.)
 */

import {
  BLOG_PATH,
  CASE_STUDIES_PATH,
  cardImage,
  pages,
  postPath,
  posts,
  profile,
  servicePath,
  services,
  site,
  studies,
  studyPath
} from "./content.mjs";

/** The site's address. Written once, in src/data/profile.ts. */
export const SITE_URL = site.url;

const latest = (dates) => [...dates].sort().pop();

/**
 * `lastmod` is the date the page's substance last changed, taken from the
 * content, not the build time. A sitemap whose every date moves on every
 * deploy is one search engines learn to ignore.
 *
 * `card` is the page's link-preview image: the in-app address it is rendered
 * from at build time, and the file it is saved to under dist/. The home page's
 * is also the card of any page that has none of its own.
 *
 * `noindex` marks a page that exists but has nothing to be found for yet. It
 * is built, linked and audited like the others, and left out of the sitemap.
 */
const page = (kind, path, dates, noindex = false) => ({
  path,
  kind,
  lastmod: latest(dates),
  noindex,
  card: { from: `/og${path === "/" ? "/home/" : path}`, file: cardImage(path).slice(1) }
});

const studyDates = studies.map((p) => p.study.updated);

// A page that lists others changes when any of them does.
export const ROUTES = [
  page("home", "/", [profile.updated, ...services.map((s) => s.updated), ...studyDates]),
  ...services.map((s) => page("service", servicePath(s.slug), [s.updated])),
  page("case-studies", CASE_STUDIES_PATH, [pages.caseStudies.updated, ...studyDates]),
  ...studies.map((p) => page("study", studyPath(p.slug), [p.study.updated])),
  page("blog", BLOG_PATH, [pages.blog.updated, ...posts.map((p) => p.updated)], posts.length === 0),
  ...posts.map((p) => page("article", postPath(p.slug), [p.updated]))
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
 * "/blog/" is written as blog/index.html. Netlify serves that file with a plain
 * 200 at /blog/, and answers /blog with a 301 to it. (Until 2026-12-26 the
 * addresses had no closing slash and the files were flat, blog.html, for the
 * same reason the other way round: the form that is linked must be the one that
 * is served.)
 */
export const fileFor = (route) =>
  route === NOT_FOUND.path ? NOT_FOUND.file : `${route.slice(1)}index.html`;

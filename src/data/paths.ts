/**
 * Every internal address, built in one place.
 *
 * The app and the build scripts (through scripts/content.mjs) both take their
 * links from here, so a page's address can change without leaving a link, a
 * canonical tag or a sitemap entry behind. When one does change, add the old
 * address to scripts/moves.mjs so that it keeps leading somewhere.
 *
 * Every address ends in a slash. Each page is built as a folder with an
 * index.html in it, and the host answers the same address without the slash
 * with a redirect. A link typed by hand without the slash therefore costs the
 * reader a round trip, and `npm run audit` fails on it.
 */
export const CASE_STUDIES_PATH = "/case-studies/";
export const BLOG_PATH = "/blog/";

export const servicePath = (slug: string) => `/${slug}/`;
export const studyPath = (slug: string) => `${CASE_STUDIES_PATH}${slug}/`;
export const postPath = (slug: string) => `${BLOG_PATH}${slug}/`;

/**
 * A page's link-preview image: "/blog/" is "/og/blog.jpg", and the home page
 * is "/og/home.jpg". The build renders one for every page.
 */
export const cardImage = (path: string) =>
  `/og/${path.split("/").filter(Boolean).join("-") || "home"}.jpg`;

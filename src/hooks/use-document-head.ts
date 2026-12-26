import { useEffect } from "react";
import { profile, site } from "@/data/profile";

/** The site's address. Written once, in src/data/profile.ts. */
export const SITE_URL = site.url;
export const SITE_NAME = profile.name;

/**
 * The link-preview card used by every page that has no card of its own: the
 * home page's, rendered at build time like the others (see pages/OgCard.tsx).
 */
export const DEFAULT_IMAGE = "/og/home.jpg";
const DEFAULT_IMAGE_ALT = `${profile.name}, ${profile.role}: ${profile.statement} Portrait on the right.`;

/**
 * Appends the site name, for a page whose title is not written out in full in
 * its content file. That is the 404 page only: every other page has a
 * `metaTitle`, which is the complete <title>.
 */
export const withSiteName = (title: string) => `${title} | ${SITE_NAME}`;

/**
 * What an indexable page tells crawlers. The max-* values lift the default
 * limits on snippet length and preview image size: this site wants to be
 * quoted, in search results and in AI answers alike.
 */
const ROBOTS_INDEX = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
const ROBOTS_NOINDEX = "noindex";

type Head = {
  /** The complete <title>. */
  title: string;
  description: string;
  /**
   * The page's address on this site, from src/data/paths.ts. Leave it out on
   * a page that has none of its own (the 404 page): it then gets no canonical
   * link and is marked noindex.
   */
  path?: string;
  /** Keep a real page out of search for now: the blog before its first article. */
  noindex?: boolean;
  /** Absolute or site-relative image for link previews. 1200x630. */
  image?: string;
  imageAlt?: string;
  /** Open Graph type. Case studies are articles; everything else is a page. */
  type?: "website" | "article";
  /** ISO dates, emitted for articles so a preview can show how fresh it is. */
  published?: string;
  modified?: string;
  /** Structured data for this page, serialised into a JSON-LD script tag. */
  jsonLd?: Record<string, unknown>;
};

const JSON_LD_ID = "page-jsonld";

/** Create or update a <meta>/<link> in <head>, matched by an attribute pair. */
function upsert(tag: "meta" | "link", match: [string, string], set: [string, string]) {
  const [matchKey, matchValue] = match;
  const selector = `${tag}[${matchKey}="${matchValue}"]`;
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = document.createElement(tag);
    el.setAttribute(matchKey, matchValue);
    document.head.appendChild(el);
  }
  el.setAttribute(set[0], set[1]);
}

/**
 * Remove a tag that does not apply to this page. Needed because a page does
 * not always start from a clean <head>: an unknown URL can be served the home
 * page's prerendered HTML, and its canonical link and structured data must not
 * survive on the 404 page that then renders over it.
 */
function remove(selector: string) {
  document.head.querySelectorAll(selector).forEach((el) => el.remove());
}

/** Set a tag when there is a value for it, remove it when there is not. */
function setOrRemove(
  tag: "meta" | "link",
  match: [string, string],
  attr: string,
  value: string | undefined
) {
  if (value) upsert(tag, match, [attr, value]);
  else remove(`${tag}[${match[0]}="${match[1]}"]`);
}

/**
 * Sets the per-page title, description, crawler directives, link-preview tags
 * and structured data.
 *
 * A client-rendered SPA otherwise serves one <title> and one description for
 * every route, which costs both search ranking and link previews. The build
 * also prerenders each route to static HTML, so what this sets ends up in the
 * served markup rather than only after the script has run.
 */
export function useDocumentHead({
  title,
  description,
  path,
  noindex = false,
  image,
  imageAlt,
  type = "website",
  published,
  modified,
  jsonLd
}: Head) {
  useEffect(() => {
    const url = path !== undefined ? `${SITE_URL}${path}` : undefined;
    const indexable = url !== undefined && !noindex;
    const imagePath = image ?? DEFAULT_IMAGE;
    const imageUrl = imagePath.startsWith("http") ? imagePath : `${SITE_URL}${imagePath}`;
    const isArticle = type === "article";

    document.title = title;

    upsert("meta", ["name", "description"], ["content", description]);
    upsert("meta", ["name", "robots"], ["content", indexable ? ROBOTS_INDEX : ROBOTS_NOINDEX]);
    setOrRemove("link", ["rel", "canonical"], "href", url);

    upsert("meta", ["property", "og:type"], ["content", type]);
    upsert("meta", ["property", "og:title"], ["content", title]);
    upsert("meta", ["property", "og:description"], ["content", description]);
    setOrRemove("meta", ["property", "og:url"], "content", url);
    upsert("meta", ["property", "og:image"], ["content", imageUrl]);
    upsert("meta", ["property", "og:image:alt"], ["content", imageAlt ?? DEFAULT_IMAGE_ALT]);
    setOrRemove("meta", ["property", "article:published_time"], "content", isArticle ? published : undefined);
    setOrRemove("meta", ["property", "article:modified_time"], "content", isArticle ? modified : undefined);

    upsert("meta", ["name", "twitter:title"], ["content", title]);
    upsert("meta", ["name", "twitter:description"], ["content", description]);
    upsert("meta", ["name", "twitter:image"], ["content", imageUrl]);

    // Replace rather than append, or a page rendered over another page's
    // markup would carry two conflicting JSON-LD blocks.
    document.getElementById(JSON_LD_ID)?.remove();
    if (jsonLd) {
      const script = document.createElement("script");
      script.id = JSON_LD_ID;
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, path, noindex, image, imageAlt, type, published, modified, jsonLd]);
}

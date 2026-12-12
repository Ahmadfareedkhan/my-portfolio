/**
 * Turns a heading into an id: "What makes the answers trustworthy" becomes
 * "what-makes-the-answers-trustworthy".
 *
 * Used for the sections of case studies and service pages, so each one has an
 * address of its own. That is what lets someone (or a search result, or an AI
 * answer) link to the part of a page that answers the question, not just to
 * the top of it.
 */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

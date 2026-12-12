import { site } from "@/data/profile";

/**
 * Visit counts, through Cloudflare Web Analytics. Off until a token is set in
 * src/data/profile.ts (`site.cloudflareAnalyticsToken`): with no token this
 * does nothing and no script is requested.
 *
 * What search engines send is measured in Search Console and Bing Webmaster
 * Tools, which need no script on the page. This is for the rest: how many
 * people arrive, and from where (LinkedIn, Upwork, an AI assistant).
 *
 * It is the only request a page makes to another company's server, so it is
 * kept narrow:
 *   - it runs only on the live address. Local builds, the prerenderer, deploy
 *     previews and the netlify.app address are neither counted nor contacted.
 *   - it is added by this function, not written into the HTML, so it cannot
 *     hold up first paint and is never part of a prerendered file (`npm run
 *     audit` fails if a page's HTML loads anything from another site).
 *
 * Cloudflare describes the beacon as setting no cookies and storing nothing on
 * the visitor's device, which is why there is no consent banner. If that ever
 * stops being true, remove the token rather than keep it.
 */
export function startAnalytics() {
  const token = site.cloudflareAnalyticsToken;
  if (!token || location.hostname !== new URL(site.url).hostname) return;

  const script = document.createElement("script");
  script.defer = true;
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.dataset.cfBeacon = JSON.stringify({ token });
  document.head.appendChild(script);
}

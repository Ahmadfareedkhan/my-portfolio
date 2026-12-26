# Ahmad Fareed Khan — Portfolio

Personal portfolio site for AI/ML engineering work: AI agents, RAG, voice AI,
document AI and machine learning pipelines at scale. A home page, one page per
kind of work (`/<slug>/`), one per case study (`/case-studies/<slug>/`) with an
index of them, and a blog (`/blog/`).

The site's address is `site.url` in `src/data/profile.ts`, and that is the only
place it is written (see [Moving to another domain](#moving-to-another-domain)).

## Stack

- **Vite** + **React 18** + **TypeScript**
- **Tailwind CSS** with **shadcn/ui** (Radix primitives)
- **next-themes** for light/dark mode
- Fonts (Instrument Sans, JetBrains Mono) are self-hosted through
  `@fontsource-variable`: no request to a third-party font service
- Contact delivery via Netlify Forms, with a `mailto:` fallback

## Local development

Requires Node.js 22+ and npm (the build and the audit use Node's built-in
WebSocket client), and a local Chrome or Edge for the prerender step.

```sh
npm install
npm run dev        # dev server on http://localhost:8080
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build, then sitemap, robots.txt, llms.txt, link-preview cards and prerender to static HTML |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint over `src/` |
| `npm run typecheck` | TypeScript check (`vite build` does **not** typecheck) |
| `npm run audit` | Build, then check the output on disk and rendered in headless Chrome (see below) |
| `npm run audit:shots` | Same, plus screenshots of every route/theme/viewport into `.audit/` |

Run `npm run lint && npm run typecheck && npm run audit` before deploying.
(`audit` builds first, so it covers `build` too.)

## Auditing

`npm run audit` checks the production build and fails the command (exit 1) on
real defects, so it works as a pre-deploy gate or in CI. It has no
dependencies: it drives Chrome over the DevTools Protocol and starts/stops
`vite preview` itself. Needs Node 22+ and a local Chrome or Edge.

It runs in two parts. First it reads the files in `dist/`, which is what a
crawler that does not run JavaScript is served (that includes most AI
crawlers). Then it renders every page in both themes at desktop and phone
width.

On disk:

- every route is prerendered, has an `<h1>` and real text, and has no theme
  class baked in
- **each page's `<head>`**: title length (max 60), meta description length
  (120-160), a robots tag that allows indexing, a canonical link and `og:url`
  that match the page's own address, complete Open Graph tags
- **structured data**: valid JSON-LD, the types each kind of page needs
  (`ProfilePage` + `Person` on the home page, `Article` on a case study,
  `Service` + `FAQPage` on a service page, `ItemList` on the case studies page,
  `BreadcrumbList` on all but the home page), no reference to a node the page
  does not define, and every marked-up question, answer, list item and region
  served present in the page's visible text
- **the copy does not repeat itself**: no run of eight or more words appears in
  two passages (a service page reusing a case study's sentence, an answer
  repeating its own page), no question is asked on two pages, and no stock
  marketing phrase ("cutting-edge", "seamless", "leverage"...) appears anywhere
- **the site's address is written in one file**, `src/data/profile.ts`
- **link-preview images** exist and are 1200x630 JPEGs
- `sitemap.xml` lists exactly the pages to be indexed, each with a real,
  non-future `<lastmod>`; `robots.txt` names the sitemap and blocks nothing;
  `llms.txt` links only to pages that exist
- **every page that moved** (`scripts/moves.mjs`) has one permanent redirect,
  straight to its new address, and nothing in the build still uses the old one
- every internal link, canonical link and structured-data URL is the exact
  address of a page, closing slash included, so none of them costs a redirect
- the content dates are real dates, not in the future, and never "updated"
  before "published"
- the 404 page exists, is marked `noindex` and has no canonical link, and no
  `/* /index.html 200` rewrite has come back (see Deployment)
- no page is an orphan: every route is linked from at least one other page
- fonts are preloaded, and no page loads a script, stylesheet, font, image or
  frame from another site

Rendered:

- text colours failing WCAG AA, measured on the **rendered** pixels with alpha
  composited over the real backdrop (an `rgba()` colour measured raw reports
  the opaque value and hides the failure)
- console errors and React warnings
- heading-level skips, `<h1>` count, missing `<main>`, a `<section>`
  without an `id`, duplicate ids
- images without `alt`, links and buttons with no accessible name
- **same-page anchors whose target does not exist on that page** (a bare
  `#about` in the shared header resolves to `/blog/#about` on the blog and
  silently does nothing - use `/#about`), and absolute links like `/#about`
  whose target does not exist on the route they point at
- internal links pointing at paths that are not known routes
- horizontal overflow at phone width
- the theme toggle switching on the **first** click for a dark-OS visitor
- the same `<head>` and structured-data checks again, on the page as it
  stands after the app has booted, and that titles, descriptions and
  canonicals are **unique across routes** (duplicates are the default failure
  mode of a client-rendered SPA)
- an address that matches no page (`/blog/typo/`) renders the 404 page, with
  nothing of a real page's `<head>` left underneath

After a build, parts of it can be run on their own:

```sh
node scripts/audit.mjs --static                         # only the on-disk checks: seconds, no Chrome
node scripts/audit.mjs --only=rag-development-services  # one page ("home" and "404" also work)
node scripts/audit.mjs --url=https://<your-domain>      # the live site
```

Against a real host it also checks what only a host can get wrong: an unknown
URL must answer 404 (not 200), every route a plain 200 with no redirect, and
every address that moved a 301 to its new page.

Note that React strips its dev warnings from production builds, so some issues
only surface against the dev server:

```sh
npm run dev
node scripts/audit.mjs --url=http://127.0.0.1:8080
```

## Configuration

The contact form (`src/components/ContactSection.tsx`) is delivered by Netlify
Forms. Netlify registers a form by reading static HTML at deploy time, so the
form is declared in `public/__forms.html`; keep its name and field names in
step with the component. Two settings live in the Netlify dashboard, not in
the repo: form detection must be enabled (Forms), and the address that
receives messages is set under Forms > Form notifications. Submissions are
also kept in the dashboard. The form works only on the Netlify-hosted site:
locally a submission fails and the visitor is offered the `mailto:` link.

### Analytics

Off by default. Search traffic is measured in Google Search Console and Bing
Webmaster Tools, which need no script on the page. To also count visits and
see where they come from, create a site in Cloudflare Web Analytics and paste
its token into `site.cloudflareAnalyticsToken` in `src/data/profile.ts`. The
beacon is then loaded on the live address only (`src/lib/analytics.ts`): not
locally, not on deploy previews, and never as part of the prerendered HTML.

### Moving to another domain

1. Change `site.url` in `src/data/profile.ts` (no trailing slash) and deploy.
   Canonical links, the sitemap, `robots.txt`, `llms.txt`, link-preview images
   and structured data all follow, and the domain printed on the preview cards
   is redrawn. `npm run audit` fails if the address is written anywhere else.
2. Add the domain to the Netlify site and point its DNS there.
3. Send one message through the contact form from the new address and check
   that it shows up under Forms in the Netlify dashboard.
4. Add the new address to Search Console and Bing Webmaster Tools, submit
   `/sitemap.xml`, and update the links on LinkedIn, GitHub and Upwork.

## Content

Content lives in data files, separate from layout. There is no CMS, and no
list of pages to keep in step: the routes, the sitemap, each page's
link-preview card and the audit are all derived from these files
(`scripts/routes.mjs` reads them through `scripts/content.mjs`).

- `src/data/projects.ts`: every project and case study. `featured: true` puts
  a project in the numbered index on the home page; a `study` object gives it a
  page at `/case-studies/<slug>/` and a row on `/case-studies/`.
- `src/data/services.ts`: one entry per kind of work, each a page at `/<slug>/`.
  A service names the case studies that prove it (`proof`), and those studies
  link back to it.
- `src/data/posts.ts`: the blog's articles, each a page at `/blog/<slug>/`,
  linked from the service and case study it belongs to. An article is made of
  paragraphs, tables of what was tried, quoted lines and drawings
  (`src/components/ArticleBlocks.tsx`). With no articles the blog page would say
  so, be marked `noindex` and stay out of the sitemap.
- `src/data/pages.ts`: titles, descriptions and openings of the home page, the
  case studies page and the blog page.
- `src/data/paths.ts`: how every address is built. Nothing else spells one out.
- `src/data/faq.ts`: the questions answered on the home page.
- `src/data/profile.ts`: the site's address, identity and contact details,
  roles, capabilities, education, and the home page's proof band.

Adding a case study, a service or an article is a data edit and nothing else.
Rules the audit enforces: `metaTitle` (the complete `<title>`) must fit in 60
characters and `metaDescription` in 120-160; `published` / `updated` are real
dates; and the copy says each thing once. Change `updated` when a page's substance changes,
not on every deploy: it feeds the sitemap's `<lastmod>`, which search engines
only trust while it stays accurate.

On the copy: every page is written from work that was done, and each data
file opens with its writing rules. A service page does not reuse a case
study's sentences (it summarises and links), an answer does not repeat the
page it sits on, and there are no definitions for their own sake. When the
audit reports shared wording, cut one of the two passages rather than reword
it: the point is to say the thing once.

A data file may import types from another data file, but not values: the build
scripts load each file on its own.

**Changing an address that is already live** takes two edits: the `slug` in the
data file, and a line in `scripts/moves.mjs` with the old address and the new
one. The build turns those lines into permanent redirects.

The home page is assembled in `src/pages/Index.tsx` from `Intro`, `Work`,
`Roles`, `About`, `Questions` and `ContactSection`. The other pages are
`Service.tsx`, `CaseStudies.tsx` (the index), `CaseStudy.tsx`, `Blog.tsx` (the
index) and `Article.tsx`, all in `src/pages/`.

## Search and AI visibility

What each page tells a search engine or an AI assistant is set in one place per
concern:

- `src/hooks/use-document-head.ts`: title, description, robots directive,
  canonical link, Open Graph and Twitter tags. A page with no address of its
  own (the 404 page) is marked `noindex` and gets no canonical. The titles and
  descriptions themselves are in the data files (`metaTitle`,
  `metaDescription`).
- `src/lib/structured-data.ts`: schema.org JSON-LD as one connected graph. The
  person, the site, each service and each case study have stable `@id`s and
  refer to one another. Nothing is marked up that the page does not also say
  in visible text.
- `scripts/sitemap.mjs`: `sitemap.xml` with a content-based `<lastmod>`, a
  `robots.txt` that allows every crawler, search and AI alike, and `_redirects`
  with a permanent redirect for every page that moved (`scripts/moves.mjs`).
- `scripts/llms.mjs`: `llms.txt` (an index) and `llms-full.txt` (the full
  text of every page as Markdown), generated from the same data as the pages.
  No search engine is known to use these for ranking; they exist so that an
  assistant handed the site's address gets clean, complete text. Both are
  served `noindex`.
- `src/pages/OgCard.tsx`: the 1200x630 link-preview card of every page,
  rendered by the app itself and screenshotted at build time, so it always
  shows the current title, numbers and domain.

## Prerendering

`npm run build` renders every page to static HTML in `dist/`:

```
dist/index.html
dist/<service>/index.html
dist/case-studies/index.html
dist/case-studies/<slug>/index.html
dist/blog/index.html
dist/404.html
dist/og/<page>.jpg            link-preview cards
```

Every address ends in a slash, and each page is a folder with an `index.html`.
Netlify serves that file with a plain 200 at `/blog/` and answers `/blog` with a
301 to it, so links must carry the slash. `src/data/paths.ts` adds it, and the
audit fails on a link without one.

A client-rendered SPA otherwise serves `<div id="root"></div>` to any crawler
that does not execute JavaScript, which makes every per-page title, description
and JSON-LD block invisible to them. `scripts/prerender.mjs` serves the build,
drives headless Chrome over the DevTools Protocol, waits for each route to
finish rendering, and writes the resulting DOM to disk. No extra dependencies.

The app still boots normally over the static markup, so the theme toggle and
the contact form are unchanged.

Details worth knowing before changing this:

- The theme class is **stripped** before serialising. Baking in whichever theme
  the prerenderer used would flash the wrong colours at every visitor with the
  opposite preference. The inline script in `index.html` re-applies the correct
  one before first paint, so keep it inline and synchronous.
- The home page is rendered **last**. Until a route's file exists the preview
  server answers with `dist/index.html`, so rendering it last means every other
  page is built from the untouched shell.
- Each page gets a `<link rel="preload">` for the font files it actually
  fetched while rendering, so the list cannot go stale when a hashed file name
  changes.
- `npm run audit` fails if a route stops being prerendered, loses its `<h1>`,
  drops below 120 words of text, or gains a baked-in theme class.

## Deployment

Netlify, configured in `netlify.toml`. The build runs
`scripts/netlify-build.sh`, which downloads a headless Chrome for the
prerender step.

- There is **no SPA rewrite** (`/* /index.html 200`). Every page is a file, so
  nothing needs a history fallback, and with one in place every mistyped URL
  answers 200 with the home page: a soft 404. Without it Netlify serves
  `dist/404.html` with a real 404 status.
- Fingerprinted files under `/assets/` are cached for a year.
- Deploy previews and branch deploys are served with `X-Robots-Tag: noindex`,
  so only the production address is ever indexed.

- Pages that moved, and the host's own `netlify.app` address, are redirected by
  `dist/_redirects`, which the build writes.

On another static host the equivalents are: serve `<path>/index.html` for
`/<path>/`, apply the rules in `dist/_redirects`, and serve `404.html` with a
404 status for anything else.

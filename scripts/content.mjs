/**
 * Loads the site's content (src/data/*.ts) into the build scripts.
 *
 * The content is TypeScript and these scripts are plain Node, so the data
 * files are run through the esbuild that Vite already ships and imported from
 * the result. No extra dependency, and no dependence on which Node version
 * happens to strip types.
 *
 * Why the scripts read the content at all: the route list, the sitemap dates
 * and llms.txt used to be (or would have to be) hand-maintained copies of
 * what the data files already say, and a copy drifts. Everything a script
 * needs to know about a page now comes from the same object the page renders.
 *
 * One constraint follows: a data file may import TYPES from another data file
 * (those are erased) but must not import values, because each file is
 * transformed on its own and a relative import would not resolve.
 */

import { readFile } from "node:fs/promises";
import { transformWithEsbuild } from "vite";

async function load(file) {
  const url = new URL(`../src/data/${file}`, import.meta.url);
  const source = await readFile(url, "utf8");
  const { code } = await transformWithEsbuild(source, file, { loader: "ts", format: "esm" });

  if (/^\s*import\s/m.test(code)) {
    throw new Error(
      `src/data/${file} imports a value from another module. Data files may only ` +
        `import types, because the build scripts load each file on its own.`
    );
  }

  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

const [profileModule, projectsModule, servicesModule, faqModule, pagesModule, postsModule, pathsModule] =
  await Promise.all([
    load("profile.ts"),
    load("projects.ts"),
    load("services.ts"),
    load("faq.ts"),
    load("pages.ts"),
    load("posts.ts"),
    load("paths.ts")
  ]);

export const { site, profile, roles, offerings, capabilities, education } = profileModule;
export const { projects } = projectsModule;
export const { services } = servicesModule;
export const { homeFaqs } = faqModule;
export const { pages } = pagesModule;
export const { posts } = postsModule;

/** The same address builders the app links with. */
export const { BLOG_PATH, CASE_STUDIES_PATH, cardImage, postPath, servicePath, studyPath } = pathsModule;

/** Projects that have a written case study, and so a page of their own. */
export const studies = projects.filter((p) => p.study);

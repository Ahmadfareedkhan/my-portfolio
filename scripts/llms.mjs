/**
 * Writes dist/llms.txt and dist/llms-full.txt after a build.
 *
 *   llms.txt       a short Markdown index of the site (the llmstxt.org format)
 *   llms-full.txt  the full text of every page, as Markdown
 *
 * Be clear-eyed about what this is for. Google has said in writing that Search,
 * AI Overviews and AI Mode ignore llms.txt, and crawler logs published in 2026
 * show the big AI crawlers almost never request it. It will not move a
 * ranking. It is here because it costs nothing to keep correct (it is
 * generated from the same content as the pages, so it cannot go stale) and
 * because the people this site is for often hand a URL to an assistant and ask
 * "should I hire this person?" - for which a clean, complete text version is
 * the best possible input. What actually gets a page cited is the page itself:
 * prerendered HTML, a clear answer near the top, and facts that can be checked.
 *
 * Both files are served with `X-Robots-Tag: noindex` (netlify.toml), so they
 * are never indexed as duplicates of the pages they summarise.
 */

import { writeFileSync, existsSync } from "node:fs";
import { SITE_URL } from "./routes.mjs";
import {
  CASE_STUDIES_PATH,
  education,
  homeFaqs,
  postPath,
  posts,
  profile,
  projects,
  roles,
  servicePath,
  services,
  studies,
  studyPath
} from "./content.mjs";

const OUT = "dist";
if (!existsSync(OUT)) {
  console.error("dist/ does not exist — run the build first.");
  process.exit(1);
}

const serviceUrl = (s) => SITE_URL + servicePath(s.slug);
const studyUrl = (p) => SITE_URL + studyPath(p.slug);
const postUrl = (p) => SITE_URL + postPath(p.slug);

/** ["United States", "Europe"] -> "the United States and Europe". */
const inWords = (regions) => {
  const named = regions.map((r) => (/^(United|Middle) /.test(r) ? `the ${r}` : r));
  return named.length > 1 ? `${named.slice(0, -1).join(", ")} and ${named.at(-1)}` : named[0];
};

// Regions he takes work from but has not yet had a client in.
const alsoServed = profile.regionsServed.filter((r) => !profile.clientRegions.includes(r));

const intro = [
  `${profile.name} is a freelance AI engineer based in ${profile.location.replace(", working remote", "")} (${profile.timezone}), working remotely and in English.`,
  `His clients so far have been in ${inWords(profile.clientRegions)}${alsoServed.length ? `, and he also takes on work from ${inWords(alsoServed)}` : ""}.`,
  `He can be hired directly or through Upwork${profile.upworkStatus ? `, where he is ${profile.upworkStatus}` : ""}.`,
  profile.available ? "He is currently available for new work." : "",
  "Named clients are Pearson and PwC, both through TenX. Other clients are described by industry, because that work was delivered under NDA or as employer work."
]
  .filter(Boolean)
  .join(" ");

const contact = [
  `- [Contact form](${SITE_URL}/#contact): the quickest way to start a project`,
  `- Email: ${profile.email}`,
  `- [Upwork](${profile.upwork}): ${profile.upworkStatus ? `${profile.upworkStatus} profile; ` : ""}hire and pay through Upwork`,
  `- [LinkedIn](${profile.linkedin})`,
  `- [GitHub](${profile.github})`
].join("\n");

// --- llms.txt ---------------------------------------------------------------

const index = `# ${profile.name}

> ${profile.summary}

${intro}

## Services

${services.map((s) => `- [${s.title}](${serviceUrl(s)}): ${s.metaDescription}`).join("\n")}

## Case studies

- [All case studies](${SITE_URL}${CASE_STUDIES_PATH}): the page that lists them
${studies
  .map((p) => `- [${p.title}](${studyUrl(p)}): ${p.summary}${p.client ? ` (${p.client}, ${p.year})` : ` (${p.year})`}`)
  .join("\n")}
${posts.length ? `\n## Articles\n\n${posts.map((p) => `- [${p.title}](${postUrl(p)}): ${p.summary}`).join("\n")}\n` : ""}
## Contact

${contact}

## Optional

- [Full text of every page](${SITE_URL}/llms-full.txt): all services, case studies, experience and FAQs in one Markdown file
`;

writeFileSync(`${OUT}/llms.txt`, index);

// --- llms-full.txt ----------------------------------------------------------

const metricLine = (m) => `- ${m.value} ${m.label}${m.from ? ` (from ${m.from})` : ""}`;
const faqBlock = (faqs) => faqs.map((f) => `**${f.q}**\n\n${f.a}`).join("\n\n");
const sectionBlock = (sections) =>
  sections.map((sec) => `### ${sec.heading}\n\n${sec.body.join("\n\n")}`).join("\n\n");
const titleOf = (slug) => projects.find((p) => p.slug === slug)?.title;

const serviceBlock = (s) => {
  const proof = s.proof.map((slug) => studies.find((p) => p.slug === slug)).filter(Boolean);
  return `## ${s.title}

URL: ${serviceUrl(s)}
Updated: ${s.updated}

${s.lead}

${sectionBlock(s.sections)}

### What you get

${s.deliverables.map((d) => `- ${d}`).join("\n")}

### Case studies

${proof.map((p) => `- [${p.title}](${studyUrl(p)}): ${p.summary}`).join("\n")}
${s.alsoBuilt.length ? `\nAlso built: ${s.alsoBuilt.map(titleOf).filter(Boolean).join(", ")}.\n` : ""}
### Questions

${faqBlock(s.faqs)}

Built with: ${s.stack.join(", ")}
`;
};

const studyBlock = (p) => `## ${p.title}

URL: ${studyUrl(p)}
${p.client ? `Client: ${p.client}\n` : ""}Year: ${p.year}
Role: ${p.study.role}
Published: ${p.study.published}${p.study.updated !== p.study.published ? `\nUpdated: ${p.study.updated}` : ""}

${p.study.plain}
${p.metrics.length ? `\n${p.metrics.map(metricLine).join("\n")}\n` : ""}
${sectionBlock(p.study.sections)}
${p.study.caveat ? `\n### Scope and limits\n\n${p.study.caveat}\n` : ""}
Built with: ${p.stack.join(", ")}
`;

/** One block of an article as Markdown, with this site's links made absolute. */
const articleBlock = (b) => {
  const absolute = (text) => text.replaceAll("](/", `](${SITE_URL}/`);
  if (typeof b === "string") return absolute(b);
  if (b.attempts)
    return b.attempts.map((a) => `- ${a.when}: ${a.what}${a.setting ? ` (${a.setting})` : ""}. ${a.result}`).join("\n");
  if (b.quote) return `> ${b.quote}\n\n${absolute(b.source)}`;
  return `Figure: ${b.caption}`;
};

const postBlock = (p) => `## ${p.title}

URL: ${postUrl(p)}
Published: ${p.published}${p.updated !== p.published ? `\nUpdated: ${p.updated}` : ""}

${p.summary}

${sectionBlock(p.sections.map((sec) => ({ ...sec, body: sec.body.map(articleBlock) })))}
`;

const otherProjects = projects.filter((p) => !p.study);

const full = `# ${profile.name}

> ${profile.summary}

${intro}

Site: ${SITE_URL}/

# Services

${services.map(serviceBlock).join("\n")}
# Case studies

${studies.map(studyBlock).join("\n")}${posts.length ? `\n# Articles\n\n${posts.map(postBlock).join("\n")}` : ""}
# Other projects

${otherProjects
  .map((p) => `- ${p.title} (${p.year}${p.client ? `, ${p.client}` : ""}): ${p.summary} Built with: ${p.stack.join(", ")}.${p.href ? ` ${p.href}` : ""}`)
  .join("\n")}

# Experience

${roles.map((r) => `- ${r.period.replace(/\s*—\s*$/, " to present")}: ${r.title}, ${r.company}. ${r.note}`).join("\n")}

# Education

- ${education.degree}, ${education.institution}
${education.certifications.map((c) => `- ${c.name}, ${c.issuer} (${c.year})`).join("\n")}

# Frequently asked questions

${faqBlock(homeFaqs)}

# Contact

${contact}
`;

writeFileSync(`${OUT}/llms-full.txt`, full);

console.log(
  `llms.txt (${(index.length / 1024).toFixed(1)} kB) and llms-full.txt (${(full.length / 1024).toFixed(1)} kB) written`
);

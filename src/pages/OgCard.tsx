import { Fragment, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { pages } from "@/data/pages";
import { BLOG_PATH, CASE_STUDIES_PATH, postPath, servicePath, studyPath } from "@/data/paths";
import { posts } from "@/data/posts";
import { getProject, studyProjects, type Metric } from "@/data/projects";
import { services } from "@/data/services";
import { profile } from "@/data/profile";
import { SITE_URL } from "@/hooks/use-document-head";

/**
 * The link-preview card for one page, at exactly 1200 x 630.
 *
 * This is not a page anyone visits. scripts/prerender.mjs opens /og followed by
 * the address of each page (/og/home for the home page) in headless Chrome at
 * build time, waits for the `data-og-ready` attribute, and saves a screenshot
 * under dist/og/. That file is what the page names as its og:image.
 *
 * Why build it from the app instead of drawing it by hand: the card uses the
 * site's own fonts, colours and data, so a renamed project, a changed metric
 * or a new domain shows up in the preview on the next build with nothing to
 * remember. (The home page's card used to be a hand-made image with the
 * domain typed into it.)
 *
 * Dark ground, statement on the left, portrait on the right, name and domain
 * along the bottom. Always dark, whatever theme the build machine prefers,
 * which is why the wrapper carries the `dark` class itself.
 */

type Card = {
  eyebrow: string;
  title: string;
  metrics: Metric[];
  /** A line of short labels, shown when there are no metrics to show. */
  tags: string[];
  /** A sentence under the title. For an article, which has neither of those. */
  text?: string;
  /** Title size, where the default for the title's length is not wanted. */
  size?: string;
};

/** The card of the page at this address, or nothing if there is no such page. */
function cardFor(address: string): Card | undefined {
  if (address === "/home/") {
    return {
      eyebrow: `Freelance ${profile.role}  /  ${profile.locationShort}`,
      // The card adds its own full stop, in the accent colour.
      title: profile.statement.replace(/\.$/, ""),
      metrics: [],
      tags: services.map((s) => s.name),
      // A statement, not a page name: it gets the large size on three lines.
      size: "text-[76px]"
    };
  }

  if (address === CASE_STUDIES_PATH) {
    return {
      eyebrow: `${studyProjects.length} projects  /  Freelance ${profile.role}`,
      title: pages.caseStudies.title,
      metrics: [],
      tags: services.map((s) => s.name)
    };
  }

  if (address === BLOG_PATH) {
    return {
      eyebrow: `Blog  /  Freelance ${profile.role}`,
      title: pages.blog.title,
      metrics: [],
      tags: services.map((s) => s.name)
    };
  }

  const project = studyProjects.find((p) => studyPath(p.slug) === address);
  if (project) {
    return {
      eyebrow: `Case study  /  ${project.year}`,
      title: project.title,
      metrics: project.metrics,
      tags: project.stack.slice(0, 4)
    };
  }

  const service = services.find((s) => servicePath(s.slug) === address);
  if (service) {
    // The same numbers the service page shows under its opening statement.
    const primary = getProject(service.proof[0]);
    return {
      eyebrow: `Service  /  ${profile.role}`,
      title: service.title,
      metrics: primary?.metrics ?? [],
      tags: service.stack.slice(0, 4)
    };
  }

  const post = posts.find((p) => postPath(p.slug) === address);
  return (
    post && {
      eyebrow: `Article  /  ${post.topic}`,
      title: post.title,
      metrics: [],
      tags: [],
      // The first sentence is what makes someone open it.
      text: post.summary.split(". ")[0].replace(/\.?$/, ".")
    }
  );
}

/** Long titles step down a size so three lines always fit above the footer. */
const titleSize = (title: string) =>
  title.length <= 22 ? "text-[76px]" : title.length <= 31 ? "text-[66px]" : "text-[58px]";

const OgCard = () => {
  const address = useParams()["*"] ?? "";
  const card = cardFor(`/${address.replace(/^\/+|\/+$/g, "")}/`);
  const [ready, setReady] = useState(false);

  // The screenshot must not be taken before the web fonts and the portrait
  // have loaded, or the card is captured in a fallback font with a blank
  // panel. The build waits for this flag rather than for a fixed delay.
  useEffect(() => {
    let cancelled = false;
    const portrait = document.querySelector<HTMLImageElement>("[data-og-portrait]");
    const imageLoaded =
      !portrait || portrait.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            portrait.addEventListener("load", () => resolve(), { once: true });
            portrait.addEventListener("error", () => resolve(), { once: true });
          });
    Promise.all([document.fonts.ready, imageLoaded]).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!card) return <p data-og-missing>No card for this address.</p>;

  // Three metrics at most: a fourth pushes each column too narrow to read.
  const metrics = card.metrics.slice(0, 3);

  return (
    <div className="dark">
      <div
        data-og-card
        data-og-ready={ready ? "" : undefined}
        className="flex h-[630px] w-[1200px] overflow-hidden bg-background text-foreground"
      >
        <div className="flex w-[800px] flex-col px-[72px] pb-[52px] pt-[64px]">
          <p className="font-mono text-[19px] uppercase tracking-[0.14em] text-muted-foreground">
            {card.eyebrow}
          </p>

          <h1
            className={`mt-[30px] text-balance font-medium leading-[1.02] tracking-[-0.04em] ${card.size ?? titleSize(card.title)}`}
          >
            {card.title}
            <span className="text-primary">.</span>
          </h1>

          {card.text && (
            <p className="mt-[34px] max-w-[600px] text-[28px] leading-[1.4] text-muted-foreground">{card.text}</p>
          )}

          {metrics.length > 0 ? (
            <ul className="mt-[34px] flex gap-[36px]">
              {metrics.map((m) => (
                <li key={m.label} className="max-w-[200px]">
                  <span className="tabular block text-[38px] font-medium leading-none tracking-[-0.035em]">
                    {m.value}
                  </span>
                  <span className="mt-[10px] block font-mono text-[15px] leading-[1.35] text-muted-foreground">
                    {m.label}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-[34px] font-mono text-[19px] leading-[1.5] text-muted-foreground">
              {/* Each label keeps its dot, so a long line breaks between
                  labels and never inside one. */}
              {card.tags.map((tag, i) => {
                const last = i === card.tags.length - 1;
                return (
                  <Fragment key={tag}>
                    <span className="whitespace-nowrap">
                      {tag}
                      {!last && " ·"}
                    </span>
                    {!last && " "}
                  </Fragment>
                );
              })}
            </p>
          )}

          <div className="mt-auto flex items-center gap-[20px] border-t border-rule pt-[30px]">
            <img src="/favicon.svg" alt="" width={52} height={52} className="h-[52px] w-[52px]" />
            <div>
              <p className="text-[26px] font-medium leading-none tracking-[-0.01em]">{profile.name}</p>
              <p className="mt-[10px] font-mono text-[17px] leading-none text-muted-foreground">
                {SITE_URL.replace("https://", "")}
              </p>
            </div>
          </div>
        </div>

        <img
          data-og-portrait
          src="/lovable-uploads/portrait-1040.jpg"
          alt=""
          className="h-[630px] w-[400px] object-cover object-top"
        />
      </div>
    </div>
  );
};

export default OgCard;

import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Diagram } from "@/components/Diagram";
import { FromTheBlog } from "@/components/FromTheBlog";
import { MetricFigure } from "@/components/MetricFigure";
import { StartProject } from "@/components/StartProject";
import { CASE_STUDIES_PATH, cardImage, servicePath, studyPath } from "@/data/paths";
import { posts } from "@/data/posts";
import { getProject, studyProjects, type CaseStudy as Study, type Project } from "@/data/projects";
import { servicesForProject } from "@/data/services";
import { profile } from "@/data/profile";
import { useDocumentHead } from "@/hooks/use-document-head";
import { caseStudyJsonLd } from "@/lib/structured-data";
import { formatDate } from "@/lib/dates";
import { slugify } from "@/lib/slug";
import NotFound from "./NotFound";

function CaseStudyPage({ project, study }: { project: Project; study: Study }) {
  // Next study in the list, so a reader who finishes one has somewhere to go.
  const next = useMemo(() => {
    const i = studyProjects.findIndex((p) => p.slug === project.slug);
    return studyProjects[(i + 1) % studyProjects.length];
  }, [project]);

  // The kinds of work this project is evidence for. Links the proof back to
  // the page a buyer of that kind of work would read next.
  const related = useMemo(() => servicesForProject(project.slug), [project]);

  // A card rendered at build time (scripts/prerender.mjs), not the study's
  // screenshot: those are WebP at odd aspect ratios, and several platforms
  // either reject WebP previews or crop them badly.
  const path = studyPath(project.slug);
  const image = cardImage(path);

  const jsonLd = useMemo(() => caseStudyJsonLd(project, image), [project, image]);

  useDocumentHead({
    title: study.metaTitle,
    description: study.metaDescription,
    path,
    image,
    imageAlt: `${project.title}: a case study by ${profile.name}, ${profile.role}.`,
    type: "article",
    published: study.published,
    modified: study.updated,
    jsonLd
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <article>
          <header className="shell pt-32 md:pt-44">
            <p className="label">
              <a href={CASE_STUDIES_PATH} className="transition-colors hover:text-foreground">
                Case studies
              </a>
              <span className="mx-2 text-muted-foreground">/</span>
              {project.year}
            </p>

            <h1 className="mt-8 max-w-[18ch] text-balance text-display font-medium">
              {project.title}
            </h1>

            {/* The plain-language line leads. A non-technical buyer should be
                able to stop reading here and still know what this is. */}
            <p className="mt-10 max-w-measure text-lead text-muted-foreground">{study.plain}</p>

            <dl className="mt-12 grid gap-8 border-t border-rule pt-8 sm:grid-cols-3">
              <div>
                <dt className="label">Role</dt>
                <dd className="mt-3 text-[0.9375rem]">{study.role}</dd>
              </div>
              {project.client && (
                <div>
                  <dt className="label">Client</dt>
                  <dd className="mt-3 text-[0.9375rem]">{project.client}</dd>
                </div>
              )}
              <div>
                <dt className="label">Built with</dt>
                <dd className="mt-3 text-[0.9375rem] leading-relaxed">
                  {project.stack.join("  ·  ")}
                </dd>
              </div>
            </dl>
          </header>

          {project.metrics.length > 0 && (
            <div className="mt-16 border-y border-rule md:mt-20">
              <div className="shell">
                <dl className="grid grid-cols-2 gap-x-8 gap-y-10 py-10 md:grid-cols-4 md:py-12">
                  {project.metrics.map((m) => (
                    <MetricFigure key={m.label} metric={m} />
                  ))}
                </dl>
              </div>
            </div>
          )}

          {study.image && (
            <div className="shell mt-16 md:mt-20">
              <figure>
                <img
                  src={study.image.src}
                  alt={study.image.alt}
                  width={study.image.width}
                  height={study.image.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full border border-rule"
                />
                <figcaption className="label mt-4">{study.image.caption}</figcaption>
              </figure>
            </div>
          )}

          <div className="shell mt-20 md:mt-28">
            <div className="grid gap-12 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-8 md:col-start-3">
                {study.sections.map((section) => (
                  <section key={section.heading} id={slugify(section.heading)} className="mb-14 last:mb-0">
                    <h2 className="text-statement font-medium tracking-tight">{section.heading}</h2>
                    <div className="mt-6 max-w-measure space-y-5 text-body text-muted-foreground">
                      {section.body.map((paragraph) => (
                        <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                      ))}
                    </div>
                  </section>
                ))}

                {study.diagram && (
                  <div className="mt-16">
                    <Diagram flow={study.diagram} />
                  </div>
                )}

                {study.caveat && (
                  <aside className="mt-16 border-l-2 border-primary pl-6">
                    <p className="label">Scope and limits</p>
                    <p className="mt-3 max-w-measure text-meta text-muted-foreground">
                      {study.caveat}
                    </p>
                  </aside>
                )}

                {project.href && (
                  <p className="mt-14">
                    <a
                      href={project.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-baseline gap-2 text-[1.0625rem] font-medium text-primary"
                    >
                      {project.hrefLabel ?? "View"}
                      <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                        &rarr;
                      </span>
                    </a>
                  </p>
                )}

                <FromTheBlog articles={posts.filter((p) => p.studies.includes(project.slug))} />

                <dl className="mt-16 grid gap-8 border-t border-rule pt-8 sm:grid-cols-3">
                  {related.length > 0 && (
                    <div className="sm:col-span-2">
                      <dt className="label">This kind of work</dt>
                      <dd className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">
                        {related.map((service) => (
                          <a key={service.slug} href={servicePath(service.slug)} className="link-underline">
                            {service.title}
                          </a>
                        ))}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="label">
                      {study.updated === study.published ? "Published" : "Updated"}
                    </dt>
                    <dd className="mt-3 text-[0.9375rem]">
                      <time dateTime={study.updated}>{formatDate(study.updated)}</time>
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </article>

        {next && next.slug !== project.slug && (
          <nav className="shell mt-24 md:mt-32" aria-label="Next case study">
            <a href={studyPath(next.slug)} className="group block border-t border-rule pt-8">
              <span className="label">Next</span>
              <span className="mt-4 block text-statement font-medium tracking-tight transition-colors group-hover:text-primary">
                {next.title}
              </span>
              <span className="mt-3 block max-w-measure text-meta text-muted-foreground">
                {next.summary}
              </span>
            </a>
          </nav>
        )}

        <StartProject />
      </main>

      <SiteFooter />
    </div>
  );
};

/**
 * Resolves the slug before any page-level hook runs. An unknown slug, or a
 * project with no written study, renders the 404 page (and the host answers
 * with a real 404 status). Its head tags must be the only ones set: effects
 * run child-first, so a head hook up here would overwrite the 404 page's
 * noindex with an indexable page's tags.
 */
const CaseStudy = () => {
  const { slug } = useParams<{ slug: string }>();
  const project = slug ? getProject(slug) : undefined;
  const study = project?.study;
  return project && study ? <CaseStudyPage project={project} study={study} /> : <NotFound />;
};

export default CaseStudy;

import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FaqList } from "@/components/Faq";
import { MetricFigure } from "@/components/MetricFigure";
import { getProject, type Project } from "@/data/projects";
import { getService, services, type Service as ServiceData } from "@/data/services";
import { profile, upworkLabel } from "@/data/profile";
import { useDocumentHead, withSiteName } from "@/hooks/use-document-head";
import { serviceJsonLd } from "@/lib/structured-data";
import { formatDate } from "@/lib/dates";
import { slugify } from "@/lib/slug";
import NotFound from "./NotFound";

const isProject = (p: Project | undefined): p is Project => Boolean(p);

/**
 * One kind of work, argued from the projects that prove it.
 *
 * The order follows what a buyer needs to decide: what this is and when it is
 * worth building, a real result, how the work is done, what they end up
 * holding, the evidence, then the questions they would otherwise have to ask.
 */
function ServicePage({ service }: { service: ServiceData }) {
  const proof = useMemo(() => service.proof.map(getProject).filter(isProject), [service]);
  const alsoBuilt = useMemo(() => service.alsoBuilt.map(getProject).filter(isProject), [service]);
  const others = services.filter((s) => s.slug !== service.slug);

  // The first proof project supplies the numbers under the opening statement.
  const primary = proof[0];

  const jsonLd = useMemo(() => serviceJsonLd(service, proof), [service, proof]);

  useDocumentHead({
    title: withSiteName(service.seoTitle),
    description: service.metaDescription,
    path: `/services/${service.slug}`,
    image: `/og/services-${service.slug}.jpg`,
    imageAlt: `${service.title}, by ${profile.name}, ${profile.role}.`,
    jsonLd
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <article>
          <header className="shell pt-32 md:pt-44">
            <p className="label">
              <a href="/#services" className="transition-colors hover:text-foreground">
                Services
              </a>
              <span className="mx-2 text-muted-foreground">/</span>
              {service.name}
            </p>

            <h1 className="mt-8 max-w-[18ch] text-balance text-display font-medium">
              {service.title}
            </h1>

            {/* Answer first. A buyer, or an assistant reading on their behalf,
                should be able to stop here and know what this is. */}
            <p className="mt-10 max-w-measure text-lead text-muted-foreground">{service.lead}</p>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <a
                href="/#contact"
                className="group inline-flex items-baseline gap-2 text-[1.0625rem] font-medium text-primary"
              >
                Start a project
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                  &rarr;
                </span>
              </a>
              <a
                href={profile.upwork}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline text-[1.0625rem] text-muted-foreground"
              >
                {upworkLabel}
                <span aria-hidden="true"> &#8599;</span>
              </a>
            </div>
          </header>

          {primary && primary.metrics.length > 0 && (
            <div className="mt-16 border-y border-rule md:mt-20">
              <div className="shell">
                <p className="label pt-6">
                  Measured on{" "}
                  <a href={`/work/${primary.slug}`} className="text-foreground transition-colors hover:text-primary">
                    {primary.title}
                  </a>
                </p>
                <dl className="grid grid-cols-2 gap-x-8 gap-y-10 py-10 md:grid-cols-4 md:py-12">
                  {primary.metrics.map((m) => (
                    <MetricFigure key={m.label} metric={m} />
                  ))}
                </dl>
              </div>
            </div>
          )}

          <div className="shell mt-20 md:mt-28">
            <div className="grid gap-12 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-8 md:col-start-3">
                {service.sections.map((section) => (
                  <section key={section.heading} id={slugify(section.heading)} className="mt-14 first:mt-0">
                    <h2 className="text-statement font-medium tracking-tight">{section.heading}</h2>
                    <div className="mt-6 max-w-measure space-y-5 text-body text-muted-foreground">
                      {section.body.map((paragraph) => (
                        <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                      ))}
                    </div>
                  </section>
                ))}

                <section id="what-you-get" className="mt-14">
                  <h2 className="text-statement font-medium tracking-tight">What you get</h2>
                  <ul className="mt-6 max-w-measure">
                    {service.deliverables.map((item) => (
                      <li key={item} className="border-t border-rule py-4 text-body text-muted-foreground">
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>

                <section id="case-studies" className="mt-14">
                  <h2 className="text-statement font-medium tracking-tight">
                    {proof.length > 1 ? "Case studies" : "Case study"}
                  </h2>
                  <ul className="mt-6">
                    {proof.map((project) => (
                      <li key={project.slug} className="border-t border-rule">
                        <a href={`/work/${project.slug}`} className="group block py-6">
                          <h3 className="text-[1.0625rem] font-medium transition-colors group-hover:text-primary">
                            {project.title}
                            <span
                              aria-hidden="true"
                              className="ml-2 inline-block text-primary transition-transform group-hover:translate-x-1"
                            >
                              &rarr;
                            </span>
                          </h3>
                          <p className="mt-2 max-w-measure text-meta text-muted-foreground">
                            {project.summary}
                          </p>
                          <p className="mt-3 font-mono text-meta text-muted-foreground">
                            {project.client ? `${project.client}, ${project.year}` : project.year}
                          </p>
                        </a>
                      </li>
                    ))}
                  </ul>

                  {alsoBuilt.length > 0 && (
                    <div className="border-t border-rule pt-6">
                      <h3 className="label">Also built</h3>
                      <ul className="mt-4 space-y-3">
                        {alsoBuilt.map((project) => (
                          <li key={project.slug} className="max-w-measure text-meta text-muted-foreground">
                            <span className="text-foreground">
                              {project.href ? (
                                <a
                                  href={project.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="link-underline"
                                >
                                  {project.title}
                                </a>
                              ) : (
                                project.title
                              )}
                            </span>
                            {" "}
                            ({project.year}). {project.summary}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>

                <section id="questions" className="mt-14">
                  <h2 className="text-statement font-medium tracking-tight">Questions</h2>
                  <FaqList items={service.faqs} />
                </section>

                <dl className="mt-14 grid gap-8 border-t border-rule pt-8 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <dt className="label">Built with</dt>
                    <dd className="mt-3 text-[0.9375rem] leading-relaxed">
                      {service.stack.join("  ·  ")}
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Updated</dt>
                    <dd className="mt-3 text-[0.9375rem]">
                      <time dateTime={service.updated}>{formatDate(service.updated)}</time>
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </article>

        <nav className="shell mt-24 md:mt-32" aria-label="Other services">
          <div className="border-t border-rule pt-8">
            <p className="label">Other services</p>
            <ul className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((s) => (
                <li key={s.slug}>
                  <a href={`/services/${s.slug}`} className="link-underline text-body">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="shell py-24 md:py-32">
          <a
            href="/#contact"
            className="group inline-flex items-baseline gap-2 text-statement font-medium tracking-tight text-primary"
          >
            Start a project
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
              &rarr;
            </span>
          </a>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

/**
 * Resolves the slug before any page-level hook runs. An unknown slug renders
 * the 404 page, and its head tags (noindex, no canonical) must be the only
 * ones set: effects run child-first, so a head hook up here would overwrite
 * them with an indexable page's.
 */
const Service = () => {
  const { slug } = useParams<{ slug: string }>();
  const service = slug ? getService(slug) : undefined;
  return service ? <ServicePage service={service} /> : <NotFound />;
};

export default Service;

import { ProjectRow } from "@/components/ProjectRow";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StartProject } from "@/components/StartProject";
import { pages } from "@/data/pages";
import { CASE_STUDIES_PATH, cardImage } from "@/data/paths";
import { profile } from "@/data/profile";
import { studyProjects } from "@/data/projects";
import { useDocumentHead } from "@/hooks/use-document-head";
import { caseStudiesJsonLd } from "@/lib/structured-data";

const page = pages.caseStudies;
const JSON_LD = caseStudiesJsonLd(studyProjects);

/**
 * Every case study, in one list. The home page shows a selection; this is the
 * page the header links to, and the parent of each study's own address.
 */
const CaseStudies = () => {
  useDocumentHead({
    title: page.metaTitle,
    description: page.metaDescription,
    path: CASE_STUDIES_PATH,
    image: cardImage(CASE_STUDIES_PATH),
    imageAlt: `${page.title} by ${profile.name}, ${profile.role}.`,
    jsonLd: JSON_LD
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <header className="shell pt-32 md:pt-44">
          <p className="label">
            <a href="/" className="transition-colors hover:text-foreground">
              Home
            </a>
            <span className="mx-2 text-muted-foreground">/</span>
            Case studies
          </p>
          <h1 className="mt-8 max-w-[18ch] text-balance text-display font-medium">{page.title}</h1>
          <p className="mt-10 max-w-measure text-lead text-muted-foreground">{page.lead}</p>
        </header>

        <section id="all" className="shell mt-16 md:mt-20">
          <div className="border-t border-rule">
            {studyProjects.map((project, i) => (
              <ProjectRow key={project.slug} project={project} index={i} heading="h2" />
            ))}
          </div>
        </section>

        <StartProject />
      </main>

      <SiteFooter />
    </div>
  );
};

export default CaseStudies;

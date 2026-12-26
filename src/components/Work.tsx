import { ProjectRow } from "@/components/ProjectRow";
import { CASE_STUDIES_PATH, studyPath } from "@/data/paths";
import { featuredProjects, otherProjects } from "@/data/projects";

/** The home page's selection: the featured projects in full, the rest by name. */
export function Work() {
  return (
    <section id="work" className="py-24 md:py-32">
      <div className="shell">
        <div className="section-head">
          <h2 className="label">Selected work</h2>
          <span className="tabular label">
            01 &mdash; {String(featuredProjects.length).padStart(2, "0")}
          </span>
        </div>

        {featuredProjects.map((project, i) => (
          <ProjectRow key={project.slug} project={project} index={i} />
        ))}

        <p className="pt-10">
          <a href={CASE_STUDIES_PATH} className="link-underline text-[1.0625rem]">
            All case studies
          </a>
        </p>

        {otherProjects.length > 0 && (
          <div className="pt-14">
            <h3 className="label">Also built</h3>
            <ul className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2">
              {otherProjects.map((project) => (
                <li key={project.slug} className="flex items-baseline justify-between gap-4">
                  <span className="text-body">
                    {project.study ? (
                      <a href={studyPath(project.slug)} className="link-underline">
                        {project.title}
                      </a>
                    ) : project.href ? (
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
                  <span className="tabular shrink-0 font-mono text-meta text-muted-foreground">
                    {project.year}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

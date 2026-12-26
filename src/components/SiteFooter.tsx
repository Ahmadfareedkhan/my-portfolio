import { BLOG_PATH, CASE_STUDIES_PATH, servicePath, studyPath } from "@/data/paths";
import { profile } from "@/data/profile";
import { studyProjects } from "@/data/projects";
import { services } from "@/data/services";

const link = "text-meta text-muted-foreground transition-colors hover:text-primary";

/**
 * A plain index of the site, on every page.
 *
 * It does a job the header cannot: every service and every case study is one
 * link away from every other page, under its own name. That helps a reader who
 * arrived deep in the site from a search result, and it is how a crawler learns
 * which pages exist and what each is called.
 *
 * Every link here is absolute, because the footer renders on every route.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-rule">
      <nav className="shell grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8" aria-label="Footer">
        <div className="lg:col-span-4">
          <p className="label">Services</p>
          <ul className="mt-5 space-y-3">
            {services.map((service) => (
              <li key={service.slug}>
                <a href={servicePath(service.slug)} className={link}>
                  {service.title}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4">
          <p className="label">Case studies</p>
          <ul className="mt-5 space-y-3">
            {studyProjects.map((project) => (
              <li key={project.slug}>
                <a href={studyPath(project.slug)} className={link}>
                  {project.title}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <p className="label">Site</p>
          <ul className="mt-5 space-y-3">
            <li>
              <a href={CASE_STUDIES_PATH} className={link}>
                All case studies
              </a>
            </li>
            <li>
              <a href={BLOG_PATH} className={link}>
                Blog
              </a>
            </li>
            <li>
              <a href="/#experience" className={link}>
                Experience
              </a>
            </li>
            <li>
              <a href="/#about" className={link}>
                About
              </a>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <p className="label">Contact</p>
          <ul className="mt-5 space-y-3">
            <li>
              <a href="/#contact" className={link}>
                Start a project
              </a>
            </li>
            <li>
              <a href={`mailto:${profile.email}`} className={link}>
                Email
              </a>
            </li>
            <li>
              <a href={profile.upwork} target="_blank" rel="noopener noreferrer" className={link}>
                Upwork
              </a>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={link}>
                LinkedIn
              </a>
            </li>
            <li>
              <a href={profile.github} target="_blank" rel="noopener noreferrer" className={link}>
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </nav>

      <div className="border-t border-rule py-8">
        <div className="shell flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.9375rem] font-medium">{profile.name}</p>
            <p className="mt-1 text-meta text-muted-foreground">
              {profile.role} &nbsp;/&nbsp; {profile.location}
            </p>
          </div>
          <span className="tabular label">&copy; {year}</span>
        </div>
      </div>
    </footer>
  );
}

/** The last line of every inner page: one link, to the contact form. */
export function StartProject() {
  return (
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
  );
}

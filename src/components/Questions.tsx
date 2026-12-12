import { FaqList } from "@/components/Faq";
import { homeFaqs } from "@/data/faq";

/**
 * The practical questions, answered before anyone has to ask them. Sits just
 * above the contact form: a reader who gets this far is deciding whether to
 * write, and these are the things that decide it.
 */
export function Questions() {
  return (
    <section id="questions" className="py-24 md:py-32">
      <div className="shell">
        <div className="section-head">
          <h2 className="label">Questions</h2>
          <span className="label">Before the first call</span>
        </div>

        <FaqList items={homeFaqs} layout="split" />
      </div>
    </section>
  );
}

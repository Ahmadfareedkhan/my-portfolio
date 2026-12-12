import type { Faq } from "@/data/faq";

/**
 * Questions and answers as plain, always-visible text.
 *
 * Deliberately not an accordion. A collapsed answer costs a reader a click per
 * question, and the point of this text is to be read in passing: by a buyer
 * scanning the page, and by a search engine or AI assistant looking for the
 * sentence that answers what it was asked. Each question is a heading so the
 * pairing of question and answer is explicit in the markup, not just visual.
 *
 * `split` puts the question beside its answer and suits a full-width section;
 * `stacked` suits a text column.
 */
export function FaqList({ items, layout = "stacked" }: { items: Faq[]; layout?: "stacked" | "split" }) {
  if (layout === "split") {
    return (
      <div>
        {items.map((item) => (
          <div key={item.q} className="border-b border-rule py-8">
            <div className="grid gap-3 md:grid-cols-12 md:gap-8">
              <h3 className="text-[1.0625rem] font-medium md:col-span-5">{item.q}</h3>
              <p className="max-w-measure text-body text-muted-foreground md:col-span-7">{item.a}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-6">
      {items.map((item) => (
        <div key={item.q} className="border-t border-rule py-6">
          <h3 className="text-[1.0625rem] font-medium">{item.q}</h3>
          <p className="mt-3 max-w-measure text-body text-muted-foreground">{item.a}</p>
        </div>
      ))}
    </div>
  );
}

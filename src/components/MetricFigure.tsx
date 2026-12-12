import type { Metric } from "@/data/projects";

/**
 * One headline number with its label, as a term/description pair inside a
 * <dl>. Used by the band under the opening statement of a case study and of a
 * service page.
 *
 * The label is the term and comes first in the markup, so a screen reader or a
 * crawler reads "top-1 accuracy, from 12.48%: 65.13%". On screen the number
 * leads, which is what `flex-col-reverse` is for. (The label used to be
 * written twice, once hidden and once visible, and was read out twice.)
 */
export function MetricFigure({ metric }: { metric: Metric }) {
  return (
    // justify-end, because in a reversed column the main axis starts at the
    // bottom: this keeps the figure at the top of a cell taller than it.
    <div className="flex flex-col-reverse justify-end">
      <dt className="mt-3 text-meta text-muted-foreground">
        {metric.label}
        {metric.from && <span className="tabular mt-1 block font-mono">from {metric.from}</span>}
      </dt>
      <dd className="tabular text-numeral font-medium">{metric.value}</dd>
    </div>
  );
}

/**
 * "2026-12-06" -> "6 December 2026".
 *
 * Pinned to UTC and to one locale on purpose. The pages are prerendered on a
 * build machine and then re-rendered in the visitor's browser; a date formatted
 * in the local time zone or locale would differ between the two and could show
 * the day before for anyone west of UTC.
 */
export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });
}

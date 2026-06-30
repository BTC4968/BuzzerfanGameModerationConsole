/**
 * Format a backend ISO timestamp for display in the viewer's local timezone.
 *
 * The backend emits timestamps without a timezone designator, so `new Date()`
 * parses them as local time and skips the UTC conversion (an IST viewer sees
 * the raw UTC clock instead of their own). We treat a zone-less string as UTC
 * by appending `Z`, then render a compact date + time in the browser locale.
 * Dropping seconds also keeps the value from wrapping in tight columns.
 */
export function formatTimestamp(iso: string): string {
  if (!iso) {
    return iso;
  }
  const trimmed = iso.trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed);
  const date = new Date(hasZone ? trimmed : `${trimmed}Z`);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

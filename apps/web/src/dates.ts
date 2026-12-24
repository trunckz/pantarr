// Dates of the interface, in the time zone of the browser.

/** The next Monday (never today) as « YYYY-MM-DD ». Read with the local calendar: toISOString() is the UTC day, one day
 *  behind just after midnight east of Greenwich. */
export function nextMonday(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((8 - now.getDay()) % 7 || 7));
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

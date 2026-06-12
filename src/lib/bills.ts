/**
 * Bill helpers. KLEC bill strings look like "HB 500", "SB 9", "HJR 50",
 * "HCR 12" — a chamber/type token plus a number.
 */

/** "HB 500" → "hb-500" (URL slug). */
export const billToSlug = (bill: string): string => bill.trim().toLowerCase().replace(/\s+/g, '-');

/** "hb-500" → "HB 500" (display name). Inverse of billToSlug for KLEC-shaped bills. */
export const slugToBill = (slug: string): string =>
  slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.toUpperCase())
    .join(' ');

/**
 * Best-effort LRC bill-record URL for the year's regular session:
 * https://apps.legislature.ky.gov/record/{yy}rs/{billtoken}.html
 * where billtoken is the lowercase, space-free bill ("hb500").
 */
export const lrcBillUrl = (year: number, bill: string): string => {
  const yy = String(year % 100).padStart(2, '0');
  const token = bill.trim().toLowerCase().replace(/\s+/g, '');
  return `https://apps.legislature.ky.gov/record/${yy}rs/${token}.html`;
};

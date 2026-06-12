/**
 * Data utilities, adapted from the KREF Watch sibling repo
 * (~/lt/kref-tracker/src/lib/utils.ts). slugify MUST stay identical to the
 * KREF repo's — kref-links cross-site URLs depend on both sites slugifying
 * employer keys the same way.
 */

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'unknown';

export type SortDirection = 'asc' | 'desc';

/** Generic comparator used by sortable tables. */
export const compareValues = (a: string | number, b: string | number, direction: SortDirection): number => {
  let cmp: number;
  if (typeof a === 'number' && typeof b === 'number') {
    cmp = a - b;
  } else {
    cmp = String(a).localeCompare(String(b), 'en', { sensitivity: 'base' });
  }
  return direction === 'asc' ? cmp : -cmp;
};

/**
 * Resolve the :year route param against the years index.
 * Returns null for non-numeric or unknown years.
 */
export const resolveYearParam = (param: string | undefined, validYears: number[]): number | null => {
  if (!param || !/^\d{4}$/.test(param)) return null;
  const year = Number(param);
  return validYears.includes(year) ? year : null;
};

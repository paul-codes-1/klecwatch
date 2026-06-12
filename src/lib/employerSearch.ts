import type { Employer } from './types';

/**
 * Filter the per-year employer list by a free-text query across name, key,
 * and industry. Every whitespace-separated term must match somewhere (AND
 * semantics). An optional exact industry filter (from ?industry=) is applied
 * first. Input order (total desc from the pipeline) is preserved.
 */
export function filterEmployers(employers: Employer[], query: string, industry = ''): Employer[] {
  let pool = employers;
  if (industry) {
    pool = pool.filter((e) => e.industry === industry);
  }
  const q = query.trim().toLowerCase();
  if (!q) return pool;
  const terms = q.split(/\s+/);
  return pool.filter((e) => {
    const haystack = `${e.name} ${e.key} ${e.industry}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

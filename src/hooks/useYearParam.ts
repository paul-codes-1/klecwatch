import { useParams } from 'react-router-dom';
import { useYears } from '../context/YearsContext';
import { resolveYearParam } from '../lib/utils';
import type { YearMeta } from '../lib/types';

export interface YearParam {
  year: number;
  meta: YearMeta | null;
}

/**
 * Read the :year route param and resolve it against the years index.
 * When there is no :year param (the `/` homepage renders the latest year's
 * overview directly), falls back to the default year so `/` is a first-class
 * page, not a redirect.
 */
export function useYearParam(): YearParam {
  const { year: param } = useParams<{ year: string }>();
  const { years, byYear, defaultYear } = useYears();
  if (param === undefined) {
    return { year: defaultYear.year, meta: defaultYear };
  }
  const resolved = resolveYearParam(param, years.map((y) => y.year));
  if (resolved === null) {
    return { year: Number(param) || 0, meta: null };
  }
  return { year: resolved, meta: byYear.get(resolved) ?? null };
}

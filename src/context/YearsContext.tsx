import { createContext, useContext, type ReactNode } from 'react';
import { getYears } from '../lib/api';
import { useData } from '../hooks/useData';
import type { YearMeta, YearsIndex } from '../lib/types';
import { LoadingNote, ErrorNote } from '../components/Status';

interface YearsContextValue {
  index: YearsIndex;
  years: YearMeta[];
  /** Newest covered year (the homepage renders its overview directly). */
  defaultYear: YearMeta;
  byYear: Map<number, YearMeta>;
}

const YearsContext = createContext<YearsContextValue | null>(null);

export function YearsProvider({ children }: { children: ReactNode }) {
  const { data, loading, error } = useData(getYears, 'years');

  if (loading) {
    return (
      <div className="container">
        <LoadingNote label="Loading year index…" />
      </div>
    );
  }
  const first = data?.years[0];
  if (error || !data || !first) {
    return (
      <div className="container">
        <ErrorNote message={error ?? 'Year index is empty.'} />
      </div>
    );
  }

  const byYear = new Map(data.years.map((y) => [y.year, y]));

  return (
    <YearsContext.Provider value={{ index: data, years: data.years, defaultYear: first, byYear }}>
      {children}
    </YearsContext.Provider>
  );
}

export function useYears(): YearsContextValue {
  const ctx = useContext(YearsContext);
  if (!ctx) throw new Error('useYears must be used inside YearsProvider');
  return ctx;
}

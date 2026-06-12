import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getEmployers } from '../lib/api';
import { useData } from '../hooks/useData';
import { useYearParam } from '../hooks/useYearParam';
import { useDebounced } from '../hooks/useDebounced';
import useTableSort from '../hooks/useTableSort';
import { compareValues, slugify } from '../lib/utils';
import { filterEmployers } from '../lib/employerSearch';
import { formatCount } from '../lib/format';
import { usePageMeta } from '../hooks/usePageMeta';
import Money from '../components/Money';
import DataTable, { type Column } from '../components/DataTable';
import SearchBox from '../components/SearchBox';
import Pagination from '../components/Pagination';
import PartialYearBadge from '../components/PartialYearBadge';
import UnknownYear from '../components/UnknownYear';
import { LoadingNote, ErrorNote, EmptyNote } from '../components/Status';
import type { Employer } from '../lib/types';

const PAGE_SIZE = 50;

type SortField = 'name' | 'industry' | 'agents' | 'comp' | 'other' | 'total';

export default function Employers() {
  const { year, meta } = useYearParam();
  const { data: employers, loading, error } = useData(() => getEmployers(year), `employers:${year}`);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounced(query);
  const [searchParams, setSearchParams] = useSearchParams();
  const industry = searchParams.get('industry') ?? '';
  const { sortField, sortDirection, handleSort } = useTableSort<SortField>('total');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, industry, sortField, sortDirection, year]);

  const filtered = useMemo(() => {
    if (!employers) return [];
    const matches = filterEmployers(employers, debouncedQuery, industry);

    const value = (e: Employer): string | number => {
      switch (sortField) {
        case 'name':
          return e.name;
        case 'industry':
          return e.industry;
        case 'agents':
          return e.agents.length;
        case 'comp':
          return e.comp;
        case 'other':
          return e.other;
        case 'total':
          return e.total;
      }
    };
    return [...matches].sort((a, b) => compareValues(value(a), value(b), sortDirection));
  }, [employers, debouncedQuery, industry, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  usePageMeta(
    `Employers — Kentucky lobbying, ${year} | KLEC Watch`,
    `Every employer that reported lobbying the Kentucky General Assembly in ${year}: total spend, lobbyist compensation, other expenses, and industry. KLEC Watch.`,
  );

  if (!meta) return <UnknownYear year={year} />;

  const base = `/y/${year}`;

  const columns: Column<Employer, SortField>[] = [
    {
      key: 'name',
      label: 'Employer',
      sortField: 'name',
      primary: true,
      render: (r) => (
        <Link className="row-link" to={`${base}/employers/${slugify(r.key)}`}>
          {r.name}
        </Link>
      ),
    },
    {
      key: 'industry',
      label: 'Industry',
      sortField: 'industry',
      render: (r) => r.industry || '—',
    },
    {
      key: 'agents',
      label: 'Lobbyists',
      sortField: 'agents',
      align: 'right',
      render: (r) => <span className="num">{formatCount(r.agents.length)}</span>,
    },
    {
      key: 'comp',
      label: 'Compensation',
      sortField: 'comp',
      align: 'right',
      render: (r) => <Money value={r.comp} />,
    },
    {
      key: 'other',
      label: 'Other',
      sortField: 'other',
      align: 'right',
      hideOnMobile: true,
      render: (r) => <Money value={r.other} />,
    },
    {
      key: 'total',
      label: 'Total',
      sortField: 'total',
      align: 'right',
      highlight: true,
      render: (r) => <Money value={r.total} />,
    },
  ];

  return (
    <div className="page container">
      <p className="kicker">
        {year} · Kentucky lobbying <PartialYearBadge meta={meta} />
      </p>
      <h1 className="page-title">Employers</h1>
      <p className="page-sub">
        Every business, association, and government body that reported lobbying the General Assembly to
        KLEC in {year}. “Compensation” is what they paid lobbyists; “other” covers receptions, events,
        and advertising.
      </p>

      <section className="section">
        {loading && <LoadingNote label="Loading employers…" />}
        {error && <ErrorNote message={error} />}
        {employers && (
          <>
            <div className="toolbar">
              <SearchBox
                value={query}
                onChange={setQuery}
                placeholder="Search employers or industries…"
                label="Search employers"
              />
              {industry && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => setSearchParams({}, { replace: true })}
                  aria-label={`Clear industry filter ${industry}`}
                >
                  {industry} <span aria-hidden="true">×</span>
                </button>
              )}
              <span className="result-count">
                {formatCount(filtered.length)} of {formatCount(employers.length)} employers
              </span>
            </div>

            {rows.length === 0 ? (
              <EmptyNote message="No employers match that search." />
            ) : (
              <DataTable
                caption={`Lobbying employers, ${year}`}
                columns={columns}
                rows={rows}
                rowKey={(r) => r.key}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
              />
            )}
            <Pagination page={page} pageCount={pageCount} onPage={setPage} />
          </>
        )}
      </section>
    </div>
  );
}

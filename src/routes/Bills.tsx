import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBills } from '../lib/api';
import { useData } from '../hooks/useData';
import { useYearParam } from '../hooks/useYearParam';
import { useDebounced } from '../hooks/useDebounced';
import useTableSort from '../hooks/useTableSort';
import { compareValues } from '../lib/utils';
import { billToSlug } from '../lib/bills';
import { formatCount } from '../lib/format';
import { usePageMeta } from '../hooks/usePageMeta';
import DataTable, { type Column } from '../components/DataTable';
import SearchBox from '../components/SearchBox';
import Pagination from '../components/Pagination';
import PartialYearBadge from '../components/PartialYearBadge';
import UnknownYear from '../components/UnknownYear';
import { LoadingNote, ErrorNote, EmptyNote } from '../components/Status';
import type { Bill } from '../lib/types';

const PAGE_SIZE = 50;

type SortField = 'bill' | 'employers';

export default function Bills() {
  const { year, meta } = useYearParam();
  const hasBills = (meta?.billCount ?? 0) > 0;
  const { data: bills, loading, error } = useData(
    () => (hasBills ? getBills(year) : Promise.resolve([])),
    `bills:${year}:${hasBills}`,
  );
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounced(query);
  const { sortField, sortDirection, handleSort } = useTableSort<SortField>('employers');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, sortField, sortDirection, year]);

  const filtered = useMemo(() => {
    if (!bills) return [];
    const q = debouncedQuery.trim().toLowerCase();
    const matches = q ? bills.filter((b) => b.bill.toLowerCase().includes(q)) : bills;

    const value = (b: Bill): string | number => {
      switch (sortField) {
        case 'bill':
          return b.bill;
        case 'employers':
          return b.employers.length;
      }
    };
    return [...matches].sort((a, b) => compareValues(value(a), value(b), sortDirection));
  }, [bills, debouncedQuery, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  usePageMeta(
    `Bills lobbied — Kentucky, ${year} | KLEC Watch`,
    `Every bill named in Kentucky lobbying disclosures in ${year}, ranked by how many employers lobbied it. KLEC Watch.`,
  );

  if (!meta) return <UnknownYear year={year} />;

  const base = `/y/${year}`;

  if (!hasBills) {
    return (
      <div className="page container">
        <p className="kicker">{year} · Kentucky lobbying</p>
        <h1 className="page-title">Bills lobbied</h1>
        <p className="page-sub">
          KLEC disclosures don’t itemize bills for {year} — bill-level data starts in 2025.{' '}
          <Link to={base} style={{ textDecoration: 'underline' }}>
            Back to the {year} overview →
          </Link>
        </p>
      </div>
    );
  }

  const columns: Column<Bill, SortField>[] = [
    {
      key: 'bill',
      label: 'Bill',
      sortField: 'bill',
      primary: true,
      render: (r) => (
        <Link className="row-link num" to={`${base}/bills/${billToSlug(r.bill)}`}>
          {r.bill}
        </Link>
      ),
    },
    {
      key: 'topEmployer',
      label: 'Biggest employer lobbying it',
      render: (r) => r.employers[0]?.name ?? '—',
    },
    {
      key: 'employers',
      label: 'Employers',
      sortField: 'employers',
      align: 'right',
      highlight: true,
      render: (r) => <span className="num">{formatCount(r.employers.length)}</span>,
    },
  ];

  return (
    <div className="page container">
      <p className="kicker">
        {year} · Kentucky lobbying <PartialYearBadge meta={meta} />
      </p>
      <h1 className="page-title">Bills lobbied</h1>
      <p className="page-sub">
        Bill numbers named in employers’ free-text KLEC disclosures, ranked by how many employers
        lobbied each one. Topics described only in prose aren’t indexed.
      </p>

      <section className="section">
        {loading && <LoadingNote label="Loading bills…" />}
        {error && <ErrorNote message={error} />}
        {bills && (
          <>
            <div className="toolbar">
              <SearchBox
                value={query}
                onChange={setQuery}
                placeholder="Search bills (e.g. HB 500)…"
                label="Search bills"
              />
              <span className="result-count">
                {formatCount(filtered.length)} of {formatCount(bills.length)} bills
              </span>
            </div>

            {rows.length === 0 ? (
              <EmptyNote message="No bills match that search." />
            ) : (
              <DataTable
                caption={`Bills lobbied, ${year}`}
                columns={columns}
                rows={rows}
                rowKey={(r) => r.bill}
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

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAgents } from '../lib/api';
import { useData } from '../hooks/useData';
import { useYearParam } from '../hooks/useYearParam';
import { useDebounced } from '../hooks/useDebounced';
import useTableSort from '../hooks/useTableSort';
import { compareValues } from '../lib/utils';
import { formatCount } from '../lib/format';
import { usePageMeta } from '../hooks/usePageMeta';
import Money from '../components/Money';
import DataTable, { type Column } from '../components/DataTable';
import SearchBox from '../components/SearchBox';
import Pagination from '../components/Pagination';
import PartialYearBadge from '../components/PartialYearBadge';
import UnknownYear from '../components/UnknownYear';
import { LoadingNote, ErrorNote, EmptyNote } from '../components/Status';
import type { Agent } from '../lib/types';

const PAGE_SIZE = 50;

type SortField = 'name' | 'clients' | 'total';

export default function Agents() {
  const { year, meta } = useYearParam();
  const { data: agents, loading, error } = useData(() => getAgents(year), `agents:${year}`);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounced(query);
  const { sortField, sortDirection, handleSort } = useTableSort<SortField>('total');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, sortField, sortDirection, year]);

  const filtered = useMemo(() => {
    if (!agents) return [];
    const q = debouncedQuery.trim().toLowerCase();
    const matches = q
      ? agents.filter((a) => {
          const haystack = `${a.name} ${a.slug}`.toLowerCase();
          return q.split(/\s+/).every((term) => haystack.includes(term));
        })
      : agents;

    const value = (a: Agent): string | number => {
      switch (sortField) {
        case 'name':
          return a.name;
        case 'clients':
          return a.clients.length;
        case 'total':
          return a.total;
      }
    };
    return [...matches].sort((a, b) => compareValues(value(a), value(b), sortDirection));
  }, [agents, debouncedQuery, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  usePageMeta(
    `Lobbyists — Kentucky lobbying, ${year} | KLEC Watch`,
    `Every registered legislative agent lobbying the Kentucky General Assembly in ${year}, with total compensation and client counts. KLEC Watch.`,
  );

  if (!meta) return <UnknownYear year={year} />;

  const base = `/y/${year}`;

  const columns: Column<Agent, SortField>[] = [
    {
      key: 'name',
      label: 'Lobbyist',
      sortField: 'name',
      primary: true,
      render: (r) => (
        <Link className="row-link" to={`${base}/agents/${r.slug}`}>
          {r.name}
        </Link>
      ),
    },
    {
      key: 'clients',
      label: 'Clients',
      sortField: 'clients',
      align: 'right',
      render: (r) => <span className="num">{formatCount(r.clients.length)}</span>,
    },
    {
      key: 'total',
      label: 'Compensation',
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
      <h1 className="page-title">Lobbyists</h1>
      <p className="page-sub">
        Registered legislative agents — KLEC’s term for lobbyists — and the compensation employers
        reported paying each one in {year}.
      </p>

      <section className="section">
        {loading && <LoadingNote label="Loading lobbyists…" />}
        {error && <ErrorNote message={error} />}
        {agents && (
          <>
            <div className="toolbar">
              <SearchBox
                value={query}
                onChange={setQuery}
                placeholder="Search lobbyists…"
                label="Search lobbyists"
              />
              <span className="result-count">
                {formatCount(filtered.length)} of {formatCount(agents.length)} lobbyists
              </span>
            </div>

            {rows.length === 0 ? (
              <EmptyNote message="No lobbyists match that search." />
            ) : (
              <DataTable
                caption={`Lobbyists, ${year}`}
                columns={columns}
                rows={rows}
                rowKey={(r) => r.slug}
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

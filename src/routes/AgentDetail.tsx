import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAgents, getAgentsIndex } from '../lib/api';
import { useData } from '../hooks/useData';
import { useYearParam } from '../hooks/useYearParam';
import { useYears } from '../context/YearsContext';
import { slugify } from '../lib/utils';
import { formatCount, formatMoney } from '../lib/format';
import { usePageMeta } from '../hooks/usePageMeta';
import Money from '../components/Money';
import DataTable, { type Column } from '../components/DataTable';
import PartialYearBadge from '../components/PartialYearBadge';
import UnknownYear from '../components/UnknownYear';
import { LoadingNote, ErrorNote } from '../components/Status';
import type { AgentClient } from '../lib/types';

interface YearRow {
  year: number;
  total: number;
}

export default function AgentDetail() {
  const { year, meta } = useYearParam();
  const { byYear } = useYears();
  const { slug = '' } = useParams<{ slug: string }>();
  const agentsState = useData(() => getAgents(year), `agents:${year}`);
  const indexState = useData(getAgentsIndex, 'agents-index');

  const agent = useMemo(
    () => agentsState.data?.find((a) => a.slug === slug) ?? null,
    [agentsState.data, slug],
  );

  const acrossYears: YearRow[] = useMemo(() => {
    if (!agent || !indexState.data) return [];
    const entry = indexState.data.find((a) => a.slug === agent.slug);
    if (!entry) return [];
    return Object.entries(entry.years)
      .map(([y, total]) => ({ year: Number(y), total }))
      .sort((a, b) => b.year - a.year);
  }, [agent, indexState.data]);

  usePageMeta(
    agent ? `${agent.name} — Kentucky lobbyist, ${year} | KLEC Watch` : 'Lobbyist — KLEC Watch',
    agent
      ? `${agent.name} reported ${formatMoney(agent.total)} in lobbying compensation from ${formatCount(agent.clients.length)} clients in Frankfort in ${year}. Client list on KLEC Watch.`
      : undefined,
  );

  if (!meta) return <UnknownYear year={year} />;

  if (agentsState.loading) {
    return (
      <div className="page container">
        <LoadingNote label="Loading lobbyist records…" />
      </div>
    );
  }
  if (agentsState.error || !agentsState.data) {
    return (
      <div className="page container">
        <ErrorNote message={agentsState.error ?? 'Lobbyist data unavailable.'} />
      </div>
    );
  }

  const base = `/y/${year}`;
  if (!agent) {
    return (
      <div className="page container">
        <p className="kicker">Not found</p>
        <h1 className="page-title">Lobbyist not found</h1>
        <p className="page-sub">
          No lobbyist matches this address in {year}.{' '}
          <Link to={`${base}/agents`} style={{ textDecoration: 'underline' }}>
            Browse lobbyists →
          </Link>
        </p>
      </div>
    );
  }

  const clientCols: Column<AgentClient>[] = [
    {
      key: 'name',
      label: 'Client',
      primary: true,
      render: (r) => (
        <Link className="row-link" to={`${base}/employers/${slugify(r.key)}`}>
          {r.name}
        </Link>
      ),
    },
    {
      key: 'comp',
      label: 'Compensation',
      align: 'right',
      highlight: true,
      render: (r) => <Money value={r.comp} />,
    },
  ];

  const yearCols: Column<YearRow>[] = [
    {
      key: 'year',
      label: 'Year',
      primary: true,
      render: (r) =>
        r.year === year ? (
          <span className="num">{r.year}</span>
        ) : (
          <Link className="row-link num" to={`/y/${r.year}/agents/${agent.slug}`}>
            {r.year}
          </Link>
        ),
    },
    {
      key: 'note',
      label: '',
      hideOnMobile: true,
      render: (r) => {
        const m = byYear.get(r.year);
        return m && !m.complete ? <span className="tag tag-partial">partial</span> : '';
      },
    },
    {
      key: 'total',
      label: 'Compensation',
      align: 'right',
      highlight: true,
      render: (r) => <Money value={r.total} />,
    },
  ];

  return (
    <div className="page container">
      <p className="kicker">
        <Link to={`${base}/agents`}>Lobbyists</Link> · {year} <PartialYearBadge meta={meta} />
      </p>
      <h1 className="page-title">{agent.name}</h1>
      <p className="page-sub">
        Registered legislative agent. Compensation as reported to KLEC by the employers who hired them
        in {year}.
      </p>

      <div className="kpi-strip">
        <div className="kpi">
          <span className="kpi-label">Total compensation</span>
          <span className="kpi-value money">{formatMoney(agent.total)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Clients</span>
          <span className="kpi-value">{formatCount(agent.clients.length)}</span>
        </div>
      </div>

      <div className="split-2">
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Clients</h2>
          </div>
          <DataTable
            caption={`Clients of ${agent.name}, ${year}`}
            columns={clientCols}
            rows={agent.clients}
            rowKey={(r) => r.key}
          />
        </section>

        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Across years</h2>
          </div>
          {indexState.loading && <LoadingNote label="Loading cross-year totals…" />}
          {indexState.error && <ErrorNote message={indexState.error} />}
          {indexState.data &&
            (acrossYears.length > 1 ? (
              <DataTable
                caption={`${agent.name} compensation across years`}
                columns={yearCols}
                rows={acrossYears}
                rowKey={(r) => String(r.year)}
              />
            ) : (
              <p className="section-note">Only appears in {year}.</p>
            ))}
        </section>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { getSummary } from '../lib/api';
import { useData } from '../hooks/useData';
import { useYearParam } from '../hooks/useYearParam';
import { useYears } from '../context/YearsContext';
import { formatCount, formatMoney } from '../lib/format';
import { usePageMeta } from '../hooks/usePageMeta';
import { slugify } from '../lib/utils';
import Money from '../components/Money';
import DataTable, { type Column } from '../components/DataTable';
import MonthlyChart from '../components/MonthlyChart';
import YearTrendChart from '../components/YearTrendChart';
import PartialYearBadge from '../components/PartialYearBadge';
import UnknownYear from '../components/UnknownYear';
import { LoadingNote, ErrorNote } from '../components/Status';
import type { IndustryTotal, TopAgent, TopEmployer } from '../lib/types';

export default function Overview() {
  const { year, meta } = useYearParam();
  const { years } = useYears();
  const { data: summary, loading, error } = useData(() => getSummary(year), `summary:${year}`);

  usePageMeta(
    meta ? `Kentucky lobbying spending, ${year} | KLEC Watch` : 'KLEC Watch — Who lobbies Frankfort',
    summary
      ? `${formatMoney(summary.totalSpend)} in reported lobbying spending by ${formatCount(summary.employerCount)} employers through ${formatCount(summary.agentCount)} lobbyists in Frankfort in ${year}. Browse employers, lobbyists, industries, and bills on KLEC Watch.`
      : undefined,
  );

  if (!meta) return <UnknownYear year={year} />;

  if (loading) {
    return (
      <div className="page container">
        <LoadingNote label="Loading year overview…" />
      </div>
    );
  }
  if (error || !summary) {
    return (
      <div className="page container">
        <ErrorNote message={error ?? 'No summary available.'} />
      </div>
    );
  }

  const base = `/y/${year}`;
  const hasBills = summary.billCount > 0;

  const employerCols: Column<TopEmployer>[] = [
    { key: 'rank', label: '#', render: (_r, i) => <span className="rank">{i + 1}</span>, hideOnMobile: true },
    {
      key: 'name',
      label: 'Employer',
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
      render: (r) => r.industry || '—',
    },
    {
      key: 'agents',
      label: 'Lobbyists',
      align: 'right',
      render: (r) => <span className="num">{formatCount(r.agentCount)}</span>,
    },
    { key: 'total', label: 'Spent', align: 'right', highlight: true, render: (r) => <Money value={r.total} /> },
  ];

  const agentCols: Column<TopAgent>[] = [
    { key: 'rank', label: '#', render: (_r, i) => <span className="rank">{i + 1}</span>, hideOnMobile: true },
    {
      key: 'name',
      label: 'Lobbyist',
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
      align: 'right',
      render: (r) => <span className="num">{formatCount(r.clientCount)}</span>,
    },
    { key: 'total', label: 'Compensation', align: 'right', highlight: true, render: (r) => <Money value={r.total} /> },
  ];

  const industryCols: Column<IndustryTotal>[] = [
    { key: 'rank', label: '#', render: (_r, i) => <span className="rank">{i + 1}</span>, hideOnMobile: true },
    {
      key: 'industry',
      label: 'Industry',
      primary: true,
      render: (r) => (
        <Link
          className="row-link"
          to={`${base}/employers?industry=${encodeURIComponent(r.industry)}`}
        >
          {r.industry}
        </Link>
      ),
    },
    {
      key: 'employers',
      label: 'Employers',
      align: 'right',
      render: (r) => <span className="num">{formatCount(r.employerCount)}</span>,
    },
    { key: 'total', label: 'Spent', align: 'right', highlight: true, render: (r) => <Money value={r.total} /> },
  ];

  return (
    <div className="page container">
      <p className="kicker">Legislative lobbying · Kentucky</p>
      <h1 className="page-title">
        {year} <PartialYearBadge meta={meta} />
      </h1>
      <p className="page-sub">
        <span className="money">{formatMoney(summary.totalSpend)}</span> in reported lobbying spending by{' '}
        {formatCount(summary.employerCount)} employers through {formatCount(summary.agentCount)} registered
        lobbyists in Frankfort.
        {meta.note ? ` ${capitalize(meta.note)}.` : ''}
      </p>

      <div className="kpi-strip">
        <div className="kpi">
          <span className="kpi-label">Total spend</span>
          <span className="kpi-value money">{formatMoney(summary.totalSpend)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Agent compensation</span>
          <span className="kpi-value money">{formatMoney(summary.totalComp)}</span>
          <span className="kpi-sub">paid to lobbyists</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Employers</span>
          <span className="kpi-value">{formatCount(summary.employerCount)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Lobbyists</span>
          <span className="kpi-value">{formatCount(summary.agentCount)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Bills lobbied</span>
          <span className="kpi-value">{hasBills ? formatCount(summary.billCount) : '—'}</span>
          {!hasBills && <span className="kpi-sub">not itemized before 2025</span>}
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">A decade of lobbying Frankfort</h2>
        </div>
        <YearTrendChart years={years} activeYear={year} />
        <p className="section-note">
          Total reported spend per year. Hatched bars are partial years; 2018 has no archived data.
          Click a year to switch.
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Money over time</h2>
        </div>
        <MonthlyChart monthly={summary.monthly} />
        <p className="section-note">
          Reported spending by month, all employers, {year}. KLEC reporting periods cluster around the
          legislative session.
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Top employers</h2>
          <Link className="section-link" to={`${base}/employers`}>
            All employers →
          </Link>
        </div>
        <DataTable
          caption={`Top lobbying employers, ${year}`}
          columns={employerCols}
          rows={summary.topEmployers}
          rowKey={(r) => r.key}
        />
        <p className="section-note">
          “Spent” is total reported to KLEC: lobbyist compensation plus other expenses (receptions,
          events, advertising).
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Top lobbyists</h2>
          <Link className="section-link" to={`${base}/agents`}>
            All lobbyists →
          </Link>
        </div>
        <DataTable
          caption={`Top lobbyists by compensation, ${year}`}
          columns={agentCols}
          rows={summary.topAgents}
          rowKey={(r) => r.slug}
        />
        <p className="section-note">
          KLEC calls them “legislative agents.” Compensation is what employers reported paying each one.
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Top industries</h2>
        </div>
        <DataTable
          caption={`Lobbying spend by industry, ${year}`}
          columns={industryCols}
          rows={summary.topIndustries}
          rowKey={(r) => r.industry}
        />
        <p className="section-note">Industry labels as registered with KLEC.</p>
      </section>
    </div>
  );
}

const capitalize = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

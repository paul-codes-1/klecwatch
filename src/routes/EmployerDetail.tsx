import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getEmployers, getEmployersIndex, getKrefLinks } from '../lib/api';
import { useData } from '../hooks/useData';
import { useYearParam } from '../hooks/useYearParam';
import { useYears } from '../context/YearsContext';
import { slugify } from '../lib/utils';
import { billToSlug } from '../lib/bills';
import { formatCount, formatMoney } from '../lib/format';
import { usePageMeta } from '../hooks/usePageMeta';
import Money from '../components/Money';
import DataTable, { type Column } from '../components/DataTable';
import MonthlyChart from '../components/MonthlyChart';
import KrefCard from '../components/KrefCard';
import PartialYearBadge from '../components/PartialYearBadge';
import UnknownYear from '../components/UnknownYear';
import { LoadingNote, ErrorNote } from '../components/Status';
import type { EmployerAgent } from '../lib/types';

interface YearRow {
  year: number;
  total: number;
}

export default function EmployerDetail() {
  const { year, meta } = useYearParam();
  const { byYear } = useYears();
  const { key: keySlug = '' } = useParams<{ key: string }>();
  const employersState = useData(() => getEmployers(year), `employers:${year}`);
  const indexState = useData(getEmployersIndex, 'employers-index');
  const krefState = useData(getKrefLinks, 'kref-links');

  const employer = useMemo(
    () => employersState.data?.find((e) => slugify(e.key) === keySlug) ?? null,
    [employersState.data, keySlug],
  );

  const acrossYears: YearRow[] = useMemo(() => {
    if (!employer || !indexState.data) return [];
    const entry = indexState.data.find((e) => e.key === employer.key);
    if (!entry) return [];
    return Object.entries(entry.years)
      .map(([y, total]) => ({ year: Number(y), total }))
      .sort((a, b) => b.year - a.year);
  }, [employer, indexState.data]);

  const krefLink = employer && krefState.data ? krefState.data[employer.key] ?? null : null;

  usePageMeta(
    employer
      ? `${employer.name} — Kentucky lobbying, ${year} | KLEC Watch`
      : 'Employer — KLEC Watch',
    employer
      ? `${employer.name} reported ${formatMoney(employer.total)} in Kentucky lobbying spending in ${year} — ${formatCount(employer.agents.length)} lobbyists${employer.bills.length ? `, ${formatCount(employer.bills.length)} bills lobbied` : ''}. KLEC Watch.`
      : undefined,
  );

  if (!meta) return <UnknownYear year={year} />;

  if (employersState.loading) {
    return (
      <div className="page container">
        <LoadingNote label="Loading employer records…" />
      </div>
    );
  }
  if (employersState.error || !employersState.data) {
    return (
      <div className="page container">
        <ErrorNote message={employersState.error ?? 'Employer data unavailable.'} />
      </div>
    );
  }

  const base = `/y/${year}`;
  if (!employer) {
    return (
      <div className="page container">
        <p className="kicker">Not found</p>
        <h1 className="page-title">Employer not found</h1>
        <p className="page-sub">
          No employer matches this address in {year}.{' '}
          <Link to={`${base}/employers`} style={{ textDecoration: 'underline' }}>
            Browse employers →
          </Link>
        </p>
      </div>
    );
  }

  const agentCols: Column<EmployerAgent>[] = [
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
          <Link className="row-link num" to={`/y/${r.year}/employers/${keySlug}`}>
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
      label: 'Spent',
      align: 'right',
      highlight: true,
      render: (r) => <Money value={r.total} />,
    },
  ];

  return (
    <div className="page container">
      <p className="kicker">
        <Link to={`${base}/employers`}>Employers</Link> · {year} <PartialYearBadge meta={meta} />
      </p>
      <h1 className="page-title">{employer.name}</h1>
      <p className="page-sub">
        {employer.industry && <span className="tag">{employer.industry}</span>}{' '}
        Spending as reported to the Kentucky Legislative Ethics Commission for {year}.
      </p>

      <div className="kpi-strip">
        <div className="kpi">
          <span className="kpi-label">Total spend</span>
          <span className="kpi-value money">{formatMoney(employer.total)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Lobbyist compensation</span>
          <span className="kpi-value money">{formatMoney(employer.comp)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Other expenses</span>
          <span className="kpi-value money">{formatMoney(employer.other)}</span>
          <span className="kpi-sub">receptions, events, advertising</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Lobbyists hired</span>
          <span className="kpi-value">{formatCount(employer.agents.length)}</span>
        </div>
      </div>

      {krefLink && <KrefCard employerKey={employer.key} name={employer.name} link={krefLink} />}

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Money over time</h2>
        </div>
        <MonthlyChart monthly={employer.monthly} />
        <p className="section-note">Reported spend by KLEC filing month, {year}.</p>
      </section>

      <div className="split-2">
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Lobbyists hired</h2>
          </div>
          <DataTable
            caption={`Lobbyists hired by ${employer.name}, ${year}`}
            columns={agentCols}
            rows={employer.agents}
            rowKey={(r) => r.slug}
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
                caption={`${employer.name} lobbying spend across years`}
                columns={yearCols}
                rows={acrossYears}
                rowKey={(r) => String(r.year)}
              />
            ) : (
              <p className="section-note">Only appears in {year}.</p>
            ))}
        </section>
      </div>

      {employer.bills.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Bills lobbied</h2>
          </div>
          <div className="bill-chips">
            {employer.bills.map((bill) => (
              <Link key={bill} className="bill-chip" to={`${base}/bills/${billToSlug(bill)}`}>
                {bill}
              </Link>
            ))}
          </div>
          <p className="section-note">
            Bill numbers extracted from the employer’s free-text disclosure — topics described only in
            prose aren’t indexed.
          </p>
        </section>
      )}
    </div>
  );
}

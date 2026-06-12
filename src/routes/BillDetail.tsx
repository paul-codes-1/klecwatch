import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getBills } from '../lib/api';
import { useData } from '../hooks/useData';
import { useYearParam } from '../hooks/useYearParam';
import { billToSlug, lrcBillUrl, slugToBill } from '../lib/bills';
import { formatCount } from '../lib/format';
import { usePageMeta } from '../hooks/usePageMeta';
import { slugify } from '../lib/utils';
import Money from '../components/Money';
import DataTable, { type Column } from '../components/DataTable';
import PartialYearBadge from '../components/PartialYearBadge';
import UnknownYear from '../components/UnknownYear';
import { LoadingNote, ErrorNote } from '../components/Status';
import type { BillEmployer } from '../lib/types';

export default function BillDetail() {
  const { year, meta } = useYearParam();
  const { billSlug = '' } = useParams<{ billSlug: string }>();
  const hasBills = (meta?.billCount ?? 0) > 0;
  const { data: bills, loading, error } = useData(
    () => (hasBills ? getBills(year) : Promise.resolve([])),
    `bills:${year}:${hasBills}`,
  );

  const bill = useMemo(
    () => bills?.find((b) => billToSlug(b.bill) === billSlug) ?? null,
    [bills, billSlug],
  );

  // Employers come pre-sorted by their full-year total spend; keep that order.
  const billName = bill?.bill ?? slugToBill(billSlug);

  usePageMeta(
    `${billName} — who lobbied it, Kentucky ${year} | KLEC Watch`,
    bill
      ? `${formatCount(bill.employers.length)} employers named ${billName} in their Kentucky lobbying disclosures in ${year}. Full list on KLEC Watch.`
      : undefined,
  );

  if (!meta) return <UnknownYear year={year} />;

  const base = `/y/${year}`;

  if (!hasBills) {
    return (
      <div className="page container">
        <p className="kicker">{year} · Kentucky lobbying</p>
        <h1 className="page-title">{billName}</h1>
        <p className="page-sub">
          KLEC disclosures don’t itemize bills for {year} — bill-level data starts in 2025.{' '}
          <Link to={base} style={{ textDecoration: 'underline' }}>
            Back to the {year} overview →
          </Link>
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page container">
        <LoadingNote label="Loading bill records…" />
      </div>
    );
  }
  if (error || !bills) {
    return (
      <div className="page container">
        <ErrorNote message={error ?? 'Bill data unavailable.'} />
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="page container">
        <p className="kicker">Not found</p>
        <h1 className="page-title">{billName}</h1>
        <p className="page-sub">
          No employer named this bill in {year} disclosures.{' '}
          <Link to={`${base}/bills`} style={{ textDecoration: 'underline' }}>
            Browse bills →
          </Link>
        </p>
      </div>
    );
  }

  const columns: Column<BillEmployer>[] = [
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
      key: 'total',
      label: `Total ${year} spend`,
      align: 'right',
      highlight: true,
      render: (r) => <Money value={r.total} />,
    },
  ];

  return (
    <div className="page container">
      <p className="kicker">
        <Link to={`${base}/bills`}>Bills</Link> · {year} <PartialYearBadge meta={meta} />
      </p>
      <h1 className="page-title">{bill.bill}</h1>
      <p className="page-sub">
        {formatCount(bill.employers.length)} employers named this bill in their {year} KLEC
        disclosures, listed by their total lobbying spend for the year (KLEC doesn’t break spending out
        per bill).
      </p>

      <p>
        <a className="lrc-link" href={lrcBillUrl(year, bill.bill)} rel="noopener">
          Bill text &amp; status at legislature.ky.gov →
        </a>
        <span className="section-note lrc-note">
          Best-effort link to the {year} regular-session record at the LRC.
        </span>
      </p>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Who lobbied it</h2>
        </div>
        <DataTable
          caption={`Employers that lobbied ${bill.bill}, ${year}`}
          columns={columns}
          rows={bill.employers}
          rowKey={(r) => r.key}
        />
      </section>
    </div>
  );
}

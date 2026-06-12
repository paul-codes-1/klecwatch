import { useNavigate } from 'react-router-dom';
import type { YearMeta } from '../lib/types';
import { formatMoney, formatMoneyCompact } from '../lib/format';

const W = 760;
const H = 250;
const PAD_TOP = 26;
const PAD_BOTTOM = 26;
const PLOT_H = H - PAD_TOP - PAD_BOTTOM;
const GAP = 10;

interface Slot {
  year: number;
  meta: YearMeta | null; // null → the 2018 hole in the record
}

/**
 * The decade trend: total reported lobbying spend per year, every year from
 * first to last covered. Missing years (2018) render as a visible gap slot,
 * partial years (2017 session-only, 2026 in progress) as hatched bars.
 * Bars navigate to that year's overview.
 */
export default function YearTrendChart({ years, activeYear }: { years: YearMeta[]; activeYear: number }) {
  const navigate = useNavigate();
  if (years.length === 0) return null;

  const byYear = new Map(years.map((y) => [y.year, y]));
  const allYears = years.map((y) => y.year);
  const minYear = Math.min(...allYears);
  const maxYear = Math.max(...allYears);

  const slots: Slot[] = [];
  for (let y = minYear; y <= maxYear; y += 1) {
    slots.push({ year: y, meta: byYear.get(y) ?? null });
  }

  const max = Math.max(...years.map((y) => y.totalSpend), 1);
  const n = slots.length;
  const barW = (W - GAP * (n - 1)) / n;
  const x = (i: number) => i * (barW + GAP);
  const barH = (total: number) => (total <= 0 ? 0 : Math.max(2, (total / max) * PLOT_H));

  const peak = years.reduce((best, y) => (y.totalSpend > best.totalSpend ? y : best), years[0] as YearMeta);

  return (
    <svg
      className="chart-svg"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Total reported lobbying spend by year, ${minYear}–${maxYear}, peaking at ${formatMoney(peak.totalSpend)} in ${peak.year}. No data for 2018.`}
    >
      <defs>
        <pattern id="partial-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" className="trend-hatch-bg" />
          <line x1="0" y1="0" x2="0" y2="6" className="trend-hatch-line" strokeWidth="2.5" />
        </pattern>
      </defs>

      <line className="chart-gridline" x1={0} x2={W} y1={PAD_TOP} y2={PAD_TOP} />
      <line className="chart-gridline" x1={0} x2={W} y1={PAD_TOP + PLOT_H / 2} y2={PAD_TOP + PLOT_H / 2} />
      <text className="chart-max-label" x={0} y={PAD_TOP - 8}>
        {formatMoney(max)} peak ({peak.year})
      </text>

      {slots.map((slot, i) => {
        if (!slot.meta) {
          // The hole in the record: a dashed empty slot, visibly skipped.
          return (
            <g key={slot.year}>
              <rect
                className="trend-gap"
                x={x(i) + 1}
                y={PAD_TOP + PLOT_H * 0.55}
                width={barW - 2}
                height={PLOT_H * 0.45 - 1}
              >
                <title>{`${slot.year} — no archived KLEC data`}</title>
              </rect>
              <text
                className="chart-axis-label trend-gap-label"
                x={x(i) + barW / 2}
                y={PAD_TOP + PLOT_H * 0.48}
                textAnchor="middle"
              >
                no data
              </text>
            </g>
          );
        }
        const meta = slot.meta;
        const h = barH(meta.totalSpend);
        const isActive = meta.year === activeYear;
        const cls = isActive ? 'trend-bar active' : 'trend-bar';
        const label = `${meta.year} — ${formatMoney(meta.totalSpend)}${meta.complete ? '' : ` (partial: ${meta.note ?? 'incomplete year'})`}`;
        return (
          <g
            key={slot.year}
            className="trend-bar-group"
            role="link"
            tabIndex={0}
            aria-label={`${meta.year} overview`}
            onClick={() => navigate(`/y/${meta.year}`)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(`/y/${meta.year}`);
              }
            }}
          >
            <rect
              className={cls}
              x={x(i)}
              y={PAD_TOP + PLOT_H - h}
              width={barW}
              height={h}
              // inline style: CSS class fill would override a presentation attribute
              style={meta.complete ? undefined : { fill: 'url(#partial-hatch)' }}
            >
              <title>{label}</title>
            </rect>
            <text
              className="chart-max-label trend-value"
              x={x(i) + barW / 2}
              y={PAD_TOP + PLOT_H - h - 5}
              textAnchor="middle"
            >
              {formatMoneyCompact(meta.totalSpend)}
            </text>
          </g>
        );
      })}

      <line className="chart-baseline" x1={0} x2={W} y1={PAD_TOP + PLOT_H + 0.75} y2={PAD_TOP + PLOT_H + 0.75} />

      {slots.map((slot, i) => (
        <text
          key={slot.year}
          className={slot.year === activeYear ? 'chart-axis-label trend-year active' : 'chart-axis-label trend-year'}
          x={x(i) + barW / 2}
          y={H - 8}
          textAnchor="middle"
        >
          {String(slot.year).replace(/^20/, '’')}
        </text>
      ))}
    </svg>
  );
}

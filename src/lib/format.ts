const money0 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const money2 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integer = new Intl.NumberFormat('en-US');

/** "$1,234,567" — whole dollars, used in tables and most rollups. */
export const formatMoney = (value: number): string => money0.format(value);

/** "$1,234,567.89" — exact, used on detail-page KPIs. */
export const formatMoneyExact = (value: number): string => money2.format(value);

/** "$27.9M" — compact, used on the decade-trend chart. */
export const formatMoneyCompact = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return money0.format(value);
};

/** "39,920" */
export const formatCount = (value: number): string => integer.format(value);

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const MONTH_ABBR = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

/** Parse "YYYY-MM-DD" as a local date (avoids the UTC off-by-one of `new Date(string)`). */
export const parseIsoDate = (date: string): Date => {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** "May 19, 2026" */
export const formatLongDate = (isoDate: string): string => {
  const d = parseIsoDate(isoDate);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};

/** "May 2023" from a full ISO date "2023-05-16" — used for KREF election labels. */
export const formatMonthYear = (isoDate: string): string => {
  const d = parseIsoDate(isoDate);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
};

/** "May 2026" from "2026-05" */
export const formatMonthLabel = (yearMonth: string): string => {
  const [y = '', m = '01'] = yearMonth.split('-');
  return `${MONTH_NAMES[Number(m) - 1] ?? m} ${y}`;
};

/** "May '26" from "2026-05" — compact axis label. */
export const formatMonthShort = (yearMonth: string): string => {
  const [y = '', m = '01'] = yearMonth.split('-');
  return `${MONTH_ABBR[Number(m) - 1] ?? m} ’${y.slice(2)}`;
};

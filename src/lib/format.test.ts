import { describe, expect, it } from 'vitest';
import {
  formatLongDate,
  formatMoney,
  formatMoneyCompact,
  formatMoneyExact,
  formatMonthLabel,
  formatMonthShort,
  formatMonthYear,
} from './format';

describe('formatMoney', () => {
  it('formats whole dollars with grouping and no cents', () => {
    expect(formatMoney(1234567)).toBe('$1,234,567');
    expect(formatMoney(27885238.64)).toBe('$27,885,239');
  });

  it('formats negatives', () => {
    expect(formatMoney(-500)).toBe('-$500');
  });
});

describe('formatMoneyExact', () => {
  it('keeps cents', () => {
    expect(formatMoneyExact(336494.19)).toBe('$336,494.19');
    expect(formatMoneyExact(100)).toBe('$100.00');
  });
});

describe('formatMoneyCompact', () => {
  it('abbreviates millions and thousands', () => {
    expect(formatMoneyCompact(27885238.64)).toBe('$27.9M');
    expect(formatMoneyCompact(4350803.59)).toBe('$4.4M');
    expect(formatMoneyCompact(98136)).toBe('$98K');
    expect(formatMoneyCompact(500)).toBe('$500');
  });
});

describe('date labels', () => {
  it('does not shift ISO dates across timezones', () => {
    // new Date('2023-11-07') would be Nov 6 in US timezones; local parsing must not.
    expect(formatLongDate('2023-11-07')).toBe('November 7, 2023');
    expect(formatMonthYear('2023-11-07')).toBe('November 2023');
  });

  it('formats KREF election labels', () => {
    expect(formatMonthYear('2023-05-16')).toBe('May 2023');
  });
});

describe('month labels', () => {
  it('formats long and short month labels', () => {
    expect(formatMonthLabel('2026-05')).toBe('May 2026');
    expect(formatMonthShort('2026-01')).toBe('Jan ’26');
  });
});

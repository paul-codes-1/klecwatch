import { describe, expect, it } from 'vitest';
import { billToSlug, lrcBillUrl, slugToBill } from './bills';

describe('billToSlug / slugToBill round trip', () => {
  const bills = ['HB 500', 'SB 9', 'HJR 50', 'HCR 12', 'SJR 6'];

  it('slugifies bills to lowercase hyphenated form', () => {
    expect(billToSlug('HB 500')).toBe('hb-500');
    expect(billToSlug('SB 9')).toBe('sb-9');
    expect(billToSlug('HJR 50')).toBe('hjr-50');
  });

  it('round-trips every KLEC bill shape', () => {
    for (const bill of bills) {
      expect(slugToBill(billToSlug(bill))).toBe(bill);
    }
  });

  it('tolerates messy whitespace', () => {
    expect(billToSlug('  HB   500 ')).toBe('hb-500');
  });
});

describe('lrcBillUrl', () => {
  it('builds the LRC regular-session record URL', () => {
    expect(lrcBillUrl(2026, 'HB 500')).toBe('https://apps.legislature.ky.gov/record/26rs/hb500.html');
    expect(lrcBillUrl(2025, 'SB 9')).toBe('https://apps.legislature.ky.gov/record/25rs/sb9.html');
  });

  it('handles multi-letter bill types', () => {
    expect(lrcBillUrl(2026, 'HJR 50')).toBe('https://apps.legislature.ky.gov/record/26rs/hjr50.html');
  });
});

import { describe, expect, it } from 'vitest';
import { compareValues, resolveYearParam, slugify } from './utils';

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('KY Chamber of Commerce')).toBe('ky-chamber-of-commerce');
  });

  it('collapses punctuation runs and trims edge hyphens (matches KREF Watch URLs)', () => {
    expect(slugify("jockey's guild")).toBe('jockey-s-guild');
    expect(slugify('ky medical services foundation, inc.(kmsf)')).toBe(
      'ky-medical-services-foundation-inc-kmsf',
    );
    expect(slugify('amazon.com services')).toBe('amazon-com-services');
  });

  it('falls back to "unknown" for empty input', () => {
    expect(slugify('')).toBe('unknown');
    expect(slugify('!!!')).toBe('unknown');
  });
});

describe('compareValues', () => {
  it('compares numbers respecting direction', () => {
    expect(compareValues(1, 2, 'asc')).toBeLessThan(0);
    expect(compareValues(1, 2, 'desc')).toBeGreaterThan(0);
  });

  it('compares strings case-insensitively', () => {
    expect(compareValues('alpha', 'Beta', 'asc')).toBeLessThan(0);
  });
});

describe('resolveYearParam', () => {
  const valid = [2026, 2025, 2024, 2019, 2017, 2016, 2015];

  it('resolves known years', () => {
    expect(resolveYearParam('2026', valid)).toBe(2026);
    expect(resolveYearParam('2015', valid)).toBe(2015);
  });

  it('rejects the 2018 gap and uncovered years', () => {
    expect(resolveYearParam('2018', valid)).toBeNull();
    expect(resolveYearParam('1999', valid)).toBeNull();
  });

  it('rejects junk', () => {
    expect(resolveYearParam(undefined, valid)).toBeNull();
    expect(resolveYearParam('20x6', valid)).toBeNull();
    expect(resolveYearParam('20266', valid)).toBeNull();
    expect(resolveYearParam('', valid)).toBeNull();
  });
});

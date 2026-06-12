import { describe, expect, it } from 'vitest';
import { filterEmployers } from './employerSearch';
import type { Employer } from './types';

const employer = (overrides: Partial<Employer>): Employer => ({
  key: 'ky chamber of commerce',
  name: 'KY Chamber of Commerce',
  industry: 'Chamber of Commerce',
  total: 336494.19,
  comp: 237320,
  other: 99174.19,
  monthly: [],
  agents: [],
  bills: [],
  ...overrides,
});

const employers: Employer[] = [
  employer({}),
  employer({ key: 'humana', name: 'Humana Inc.', industry: 'Health Care', total: 200000 }),
  employer({ key: 'university of louisville', name: 'University of Louisville', industry: 'University', total: 13465 }),
  employer({ key: 'keeneland', name: 'Keeneland Association, Inc.', industry: 'Horse Racing', total: 90000 }),
];

describe('filterEmployers', () => {
  it('returns everything (in input order) for an empty query', () => {
    expect(filterEmployers(employers, '')).toEqual(employers);
    expect(filterEmployers(employers, '   ')).toEqual(employers);
  });

  it('matches name case-insensitively', () => {
    expect(filterEmployers(employers, 'HUMANA')).toEqual([employers[1]]);
  });

  it('matches the normalized key and industry', () => {
    expect(filterEmployers(employers, 'louisville')).toEqual([employers[2]]);
    expect(filterEmployers(employers, 'health care')).toEqual([employers[1]]);
  });

  it('requires every term to match (AND semantics)', () => {
    expect(filterEmployers(employers, 'university louisville')).toEqual([employers[2]]);
    expect(filterEmployers(employers, 'university humana')).toEqual([]);
  });

  it('applies an exact industry filter before the query', () => {
    expect(filterEmployers(employers, '', 'Health Care')).toEqual([employers[1]]);
    expect(filterEmployers(employers, 'keeneland', 'Health Care')).toEqual([]);
    expect(filterEmployers(employers, 'keeneland', 'Horse Racing')).toEqual([employers[3]]);
  });

  it('returns empty for no matches', () => {
    expect(filterEmployers(employers, 'zzzz')).toEqual([]);
  });
});

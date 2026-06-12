import type {
  Agent,
  AgentIndexEntry,
  Bill,
  Employer,
  EmployerIndexEntry,
  KrefLinks,
  YearsIndex,
  YearSummary,
} from './types';

const DATA_BASE = `${import.meta.env.BASE_URL}data`;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Request failed (${res.status}) loading ${path}`);
  }
  return (await res.json()) as T;
}

/**
 * Module-level promise caches keyed by year, so switching back to an
 * already-visited year is instant and concurrent loads of the same file
 * dedupe to one request. Failed loads are evicted so a retry can succeed.
 */
function cachedFetch<T>(cache: Map<string, Promise<T>>, key: string, path: string): Promise<T> {
  const existing = cache.get(key);
  if (existing) return existing;
  const promise = fetchJson<T>(path).catch((err: unknown) => {
    cache.delete(key);
    throw err;
  });
  cache.set(key, promise);
  return promise;
}

/** Single-file caches (years index, cross-year indexes, kref links). */
function singleton<T>(path: string): () => Promise<T> {
  let promise: Promise<T> | null = null;
  return () => {
    if (!promise) {
      promise = fetchJson<T>(path).catch((err: unknown) => {
        promise = null;
        throw err;
      });
    }
    return promise;
  };
}

const summaryCache = new Map<string, Promise<YearSummary>>();
const employersCache = new Map<string, Promise<Employer[]>>();
const agentsCache = new Map<string, Promise<Agent[]>>();
const billsCache = new Map<string, Promise<Bill[]>>();

export const getYears = singleton<YearsIndex>(`${DATA_BASE}/years.json`);

/** Cross-year totals for detail pages + global search. */
export const getEmployersIndex = singleton<EmployerIndexEntry[]>(`${DATA_BASE}/employers-index.json`);
export const getAgentsIndex = singleton<AgentIndexEntry[]>(`${DATA_BASE}/agents-index.json`);

/** Employers that also appear in KREF Watch campaign-finance data. */
export const getKrefLinks = singleton<KrefLinks>(`${DATA_BASE}/kref-links.json`);

export const getSummary = (year: number): Promise<YearSummary> =>
  cachedFetch(summaryCache, String(year), `${DATA_BASE}/y/${year}/summary.json`);

/** ~500 KB — only call from employer views. Sorted by total desc. */
export const getEmployers = (year: number): Promise<Employer[]> =>
  cachedFetch(employersCache, String(year), `${DATA_BASE}/y/${year}/employers.json`);

/** ~300 KB — only call from lobbyist views. Sorted by total desc. */
export const getAgents = (year: number): Promise<Agent[]> =>
  cachedFetch(agentsCache, String(year), `${DATA_BASE}/y/${year}/agents.json`);

/** Only exists for 2025 and 2026 — gate calls on yearMeta.billCount > 0. */
export const getBills = (year: number): Promise<Bill[]> =>
  cachedFetch(billsCache, String(year), `${DATA_BASE}/y/${year}/bills.json`);

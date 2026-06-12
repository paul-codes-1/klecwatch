// build-data.mjs — KLEC lobbying data pipeline.
//
// Inputs (see fetch-klec.mjs):
//   data/raw/comp/<year>.txt  — Legislative Agent Compensation: agent;period;employer;$amount
//   data/raw/exp/<year>.txt   — Employer Expenses: employer;period;AE;RME;EXP;LACOMP;TOTAL
//   data/raw/nob/<year>.txt   — Employer Expenses by Industry (industry;employer;period;cols…)
//   data/raw/bills/<year>.pdf — Bills Lobbied (employer → free text incl. bill numbers)
//
// Column semantics from KLEC's own PDF headers: EMP AE / EMP RME / EMP EXP /
// LA COMP / TOTAL. We expose LA COMP as "agent compensation", the sum of the
// first three as "other employer expenses", and TOTAL as reported.
//
// Outputs (public/data/):
//   years.json                      — index of covered years (+ completeness notes)
//   y/<year>/summary.json           — KPIs, top employers/agents/industries, monthly series
//   y/<year>/employers.json         — full employer rollup with per-agent compensation
//   y/<year>/agents.json            — full agent rollup with client lists
//   y/<year>/bills.json             — bill → employers (2025+ only)
//   employers-index.json            — every employer across years (per-year totals)
//   agents-index.json               — every agent across years (per-year totals)

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { normalizeEmployer } from './employer-normalize.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(ROOT, 'public', 'data');

const slugify = (v) => String(v).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'unknown';
const round2 = (n) => Math.round(n * 100) / 100;
const parseMoney = (v) => {
  const n = Number(String(v).replace(/[$,]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
// "01/01/2026 01/31/2026" or "01/01/2026  -  01/31/2026" → "2026-01"
const periodMonth = (v) => {
  const m = String(v).match(/^(\d{2})\/\d{2}\/(\d{4})/);
  return m ? `${m[2]}-${m[1]}` : '';
};
const writeJson = (file, obj) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj), 'utf8');
};
const readLines = (p) => fs.readFileSync(p, 'utf8').split(/\r?\n/).filter((l) => l.trim());

// Agent names are filed "Last First [Middle]". Flip two-token names for display;
// keep longer ones as-filed (multi-word surnames are ambiguous).
const agentDisplay = (raw) => {
  const parts = raw.trim().split(/\s+/);
  if (parts.length === 2) return `${parts[1]} ${parts[0]}`;
  if (parts.length === 3) return `${parts[1]} ${parts[2]} ${parts[0]}`;
  return raw.trim();
};

// ---------- load industry map (employer name → industry), latest year wins ----------
const industryByEmployer = new Map();
const nobDir = path.join(RAW, 'nob');
if (fs.existsSync(nobDir)) {
  for (const f of fs.readdirSync(nobDir).filter((x) => x.endsWith('.txt')).sort()) {
    for (const line of readLines(path.join(nobDir, f))) {
      const parts = line.split(';');
      if (parts.length >= 3) {
        const norm = normalizeEmployer(parts[1]);
        if (norm) industryByEmployer.set(norm.key, parts[0].trim());
      }
    }
  }
}

// ---------- bills lobbied (PDF → employer key → bill ids) ----------
const BILL_RE = /\b(HB|SB|HJR|SJR|HCR|SCR|HR|SR)\s?(\d{1,4})\b/gi;
function parseBills(year) {
  const pdf = path.join(RAW, 'bills', `${year}.pdf`);
  if (!fs.existsSync(pdf)) return null;
  const text = execFileSync('pdftotext', [pdf, '-'], { maxBuffer: 64 * 1024 * 1024 }).toString();
  const lines = text.split('\n');
  // Employer-name lines: non-empty, not a date range, not header/footer boilerplate.
  // We track the "current employer" and attribute bill tokens to it.
  const byEmployer = new Map(); // key -> {name, bills:Set}
  let current = null;
  const isDateRange = (l) => /^\d{2}\/\d{2}\/\d{4}\s+to\s+\d{2}\/\d{2}\/\d{4}/.test(l.trim());
  const isBoiler = (l) => /Kentucky Registered Employer|Bills Lobbied|^Employer Name$|^\s*Page \d|^\s*\d+\s*$|^\s*$/.test(l) || /^[A-Z][a-z]+ \d{2}, \d{4}$/.test(l.trim());
  // Heuristic: a line is an employer header if it matches a known employer name
  // from the exp file for that year (exact, trimmed).
  const known = knownEmployersByYear.get(year) || new Map(); // rawName -> key
  for (const lineRaw of lines) {
    const line = lineRaw.trim();
    if (!line || isBoiler(lineRaw)) continue;
    if (known.has(line)) {
      const key = known.get(line);
      if (!byEmployer.has(key)) byEmployer.set(key, { name: line, bills: new Set() });
      current = byEmployer.get(key);
      continue;
    }
    if (!current) continue;
    if (isDateRange(line)) continue;
    for (const m of line.matchAll(BILL_RE)) {
      current.bills.add(`${m[1].toUpperCase()} ${Number(m[2])}`);
    }
  }
  return byEmployer;
}

// ---------- per-year processing ----------
const years = [];
const employersAll = new Map(); // key -> {name, years: {y: total}}
const agentsAll = new Map(); // slug -> {name, years: {y: comp}}
const knownEmployersByYear = new Map();

const compYears = fs.readdirSync(path.join(RAW, 'comp')).filter((f) => f.endsWith('.txt')).map((f) => Number(f.replace('.txt', ''))).sort();

for (const year of compYears) {
  const meta = JSON.parse(fs.readFileSync(path.join(RAW, 'comp', `${year}.meta.json`), 'utf8'));

  // --- exp file: authoritative employer spending ---
  const employers = new Map(); // key -> rollup
  const rawNameToKey = new Map();
  const monthly = new Map();
  let totalSpend = 0;
  for (const line of readLines(path.join(RAW, 'exp', `${year}.txt`))) {
    const parts = line.split(';');
    if (parts.length < 7) continue;
    const [name, period, ae, rme, exp, comp, total] = parts;
    const norm = normalizeEmployer(name);
    if (!norm) continue;
    rawNameToKey.set(name.trim(), norm.key);
    let e = employers.get(norm.key);
    if (!e) {
      e = { key: norm.key, name: name.trim(), industry: industryByEmployer.get(norm.key) || '', total: 0, comp: 0, other: 0, monthly: new Map(), agents: new Map(), bills: [] };
      employers.set(norm.key, e);
    }
    const tot = parseMoney(total);
    const compAmt = parseMoney(comp);
    const otherAmt = parseMoney(ae) + parseMoney(rme) + parseMoney(exp);
    e.total += tot;
    e.comp += compAmt;
    e.other += otherAmt;
    totalSpend += tot;
    const month = periodMonth(period);
    if (month) {
      e.monthly.set(month, round2((e.monthly.get(month) || 0) + tot));
      monthly.set(month, round2((monthly.get(month) || 0) + tot));
    }
  }
  knownEmployersByYear.set(year, rawNameToKey);

  // --- comp file: per-agent itemization ---
  const agents = new Map(); // slug -> rollup
  let totalComp = 0;
  const compLines = readLines(path.join(RAW, 'comp', `${year}.txt`));
  for (const line of compLines) {
    const parts = line.split(';');
    if (parts.length < 4 || parts[0] === 'Legislative Agent') continue;
    const [agentRaw, period, employerRaw, amountRaw] = parts;
    if (!/\d{2}\/\d{2}\/\d{4}/.test(period)) continue;
    const amount = parseMoney(amountRaw);
    const slug = slugify(agentRaw);
    const display = agentDisplay(agentRaw);
    let a = agents.get(slug);
    if (!a) {
      a = { slug, name: display, total: 0, clients: new Map() };
      agents.set(slug, a);
    }
    a.total += amount;
    totalComp += amount;
    const norm = normalizeEmployer(employerRaw);
    const empKey = norm ? norm.key : slugify(employerRaw);
    a.clients.set(empKey, round2((a.clients.get(empKey) || 0) + amount));
    const e = employers.get(empKey);
    if (e) e.agents.set(slug, { slug, name: display, comp: round2((e.agents.get(slug)?.comp || 0) + amount) });
  }

  // --- bills (2025+) ---
  const billsByEmployer = parseBills(year);
  const bills = new Map(); // bill -> Set(empKey)
  if (billsByEmployer) {
    for (const [key, rec] of billsByEmployer) {
      const e = employers.get(key);
      if (e) e.bills = [...rec.bills].sort();
      for (const b of rec.bills) {
        if (!bills.has(b)) bills.set(b, new Set());
        bills.get(b).add(key);
      }
    }
  }

  // --- emit ---
  const yDir = path.join(OUT, 'y', String(year));
  const empList = [...employers.values()].sort((a, b) => b.total - a.total).map((e) => ({
    key: e.key, name: e.name, industry: e.industry,
    total: round2(e.total), comp: round2(e.comp), other: round2(e.other),
    monthly: [...e.monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, total]) => ({ month, total })),
    agents: [...e.agents.values()].sort((a, b) => b.comp - a.comp),
    bills: e.bills,
  }));
  writeJson(path.join(yDir, 'employers.json'), empList);

  const agentList = [...agents.values()].sort((a, b) => b.total - a.total).map((a) => ({
    slug: a.slug, name: a.name, total: round2(a.total),
    clients: [...a.clients.entries()]
      .map(([key, comp]) => ({ key, name: employers.get(key)?.name || key, comp }))
      .sort((x, y) => y.comp - x.comp),
  }));
  writeJson(path.join(yDir, 'agents.json'), agentList);

  if (bills.size > 0) {
    writeJson(path.join(yDir, 'bills.json'), [...bills.entries()]
      .map(([bill, keys]) => ({
        bill,
        employers: [...keys].map((k) => ({ key: k, name: employers.get(k)?.name || k, total: round2(employers.get(k)?.total || 0) })).sort((a, b) => b.total - a.total),
      }))
      .sort((a, b) => b.employers.length - a.employers.length));
  }

  const industries = new Map();
  for (const e of empList) {
    if (!e.industry) continue;
    const ind = industries.get(e.industry) || { industry: e.industry, total: 0, employerCount: 0 };
    ind.total = round2(ind.total + e.total);
    ind.employerCount++;
    industries.set(e.industry, ind);
  }

  writeJson(path.join(yDir, 'summary.json'), {
    year, complete: meta.complete, note: meta.note,
    source: meta.source, fetchedAt: meta.fetchedAt,
    totalSpend: round2(totalSpend), totalComp: round2(totalComp),
    employerCount: empList.length, agentCount: agentList.length, billCount: bills.size,
    topEmployers: empList.slice(0, 25).map(({ monthly, agents, bills, ...e }) => ({ ...e, agentCount: agents.length })),
    topAgents: agentList.slice(0, 25).map((a) => ({ slug: a.slug, name: a.name, total: a.total, clientCount: a.clients.length })),
    topIndustries: [...industries.values()].sort((a, b) => b.total - a.total).slice(0, 20),
    monthly: [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, total]) => ({ month, total })),
  });

  years.push({ year, complete: meta.complete, note: meta.note, totalSpend: round2(totalSpend), totalComp: round2(totalComp), employerCount: empList.length, agentCount: agentList.length, billCount: bills.size });

  for (const e of empList) {
    const rec = employersAll.get(e.key) || { key: e.key, name: e.name, industry: e.industry, years: {} };
    rec.name = e.name;
    if (e.industry) rec.industry = e.industry;
    rec.years[year] = e.total;
    employersAll.set(e.key, rec);
  }
  for (const a of agentList) {
    const rec = agentsAll.get(a.slug) || { slug: a.slug, name: a.name, years: {} };
    rec.years[year] = a.total;
    agentsAll.set(a.slug, rec);
  }
  console.log(`${year}: spend $${Math.round(totalSpend).toLocaleString()}, comp $${Math.round(totalComp).toLocaleString()}, ${empList.length} employers, ${agentList.length} agents, ${bills.size} bills`);
}

writeJson(path.join(OUT, 'years.json'), {
  generatedAt: new Date().toISOString(),
  source: 'Kentucky Legislative Ethics Commission public reports (klec.ky.gov/Reports) + Internet Archive snapshots for historical years',
  gaps: '2018 unavailable (no archived snapshot); 2017 covers Q1 (session) only',
  years: years.sort((a, b) => b.year - a.year),
});
writeJson(path.join(OUT, 'employers-index.json'), [...employersAll.values()].sort((a, b) => {
  const ta = Object.values(a.years).reduce((s, x) => s + x, 0);
  const tb = Object.values(b.years).reduce((s, x) => s + x, 0);
  return tb - ta;
}));
writeJson(path.join(OUT, 'agents-index.json'), [...agentsAll.values()].sort((a, b) => {
  const ta = Object.values(a.years).reduce((s, x) => s + x, 0);
  const tb = Object.values(b.years).reduce((s, x) => s + x, 0);
  return tb - ta;
}));
console.log(`\nWrote ${years.length} years to ${OUT}`);

// ---------- cross-link to KREF Watch (sibling repo, same machine) ----------
// Emits kref-links.json: KLEC employer key -> the krefwatch election where that
// employer's campaign-giving total is largest. The SPA uses it to cross-link
// employer pages to https://krefwatch.com/e/<date>/employers/<slugified-key>.
try {
  const KREF = path.join(ROOT, '..', 'kref-tracker', 'public', 'data', 'e');
  const best = new Map();
  for (const date of fs.readdirSync(KREF)) {
    const f = path.join(KREF, date, 'employers.json');
    if (!fs.existsSync(f)) continue;
    for (const e of JSON.parse(fs.readFileSync(f, 'utf8'))) {
      const cur = best.get(e.key);
      if (!cur || e.total > cur.total) best.set(e.key, { date, total: e.total });
    }
  }
  const klecKeys = new Set([...employersAll.keys()]);
  const overlap = {};
  for (const [k, v] of best) if (klecKeys.has(k)) overlap[k] = v;
  writeJson(path.join(OUT, 'kref-links.json'), overlap);
  console.log(`kref-links.json: ${Object.keys(overlap).length} cross-linked employers`);
} catch (err) {
  console.warn('kref cross-link skipped:', err.message);
}

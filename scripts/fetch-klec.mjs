// fetch-klec.mjs — acquire KLEC lobbying data files, live + Wayback backfill.
//
// KLEC publishes only the current year (LAComp.txt / EmpExp2015.txt) and prior
// year (LACompPrior.txt / EmpExp2015Prior.txt) at stable URLs. Historical years
// come from Wayback Machine snapshots: a snapshot of the *Prior* file taken in
// year Y+1 contains the complete year Y.
//
// Output: data/raw/comp/<year>.txt, data/raw/exp/<year>.txt (+ .meta.json sidecars).
// Known gaps: 2017 is partial (Q1 snapshot only — covers the session), 2018 has
// no usable snapshot at all.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const RAW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'raw');
const LIVE = 'https://klec.ky.gov/Reports/Reports';
const WB = (ts, file) => `http://web.archive.org/web/${ts}id_/http://klec.ky.gov/Reports/Reports/${file}`;

// Per-year source map, from CDX surveys of LACompPrior/EmpExp2015Prior (2026-06-11).
// kind: 'live' fetches LIVE/<file>; 'wayback' fetches the snapshot.
const SOURCES = [
  { year: 2015, comp: { ts: '20161222213835', file: 'LACompPrior.txt' }, exp: { ts: '20161202012336', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2016, comp: { ts: '20170325213809', file: 'LACompPrior.txt' }, exp: { ts: '20170324210123', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2017, comp: { ts: '20170325024610', file: 'LAComp.txt' }, exp: { ts: '20170324210123', file: 'EmpExp2015.txt' }, complete: false, note: 'Q1 snapshot only — covers the 2017 session' },
  // 2018: no snapshot of LAComp during 2018 nor LACompPrior during 2019 — year missing.
  { year: 2019, comp: { ts: '20201022132257', file: 'LACompPrior.txt' }, exp: { ts: '20201023145145', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2020, comp: { ts: '20211021103830', file: 'LACompPrior.txt' }, exp: { ts: '20211021104536', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2021, comp: { ts: '20220521144142', file: 'LACompPrior.txt' }, exp: { ts: '20220521145116', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2022, comp: { ts: '20230502033136', file: 'LACompPrior.txt' }, exp: { ts: '20230502033225', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2023, comp: { ts: '20240602180549', file: 'LACompPrior.txt' }, exp: { ts: '20240602180606', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2024, comp: { ts: '20250525215704', file: 'LACompPrior.txt' }, exp: { ts: '20250525215723', file: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2025, comp: { live: 'LACompPrior.txt' }, exp: { live: 'EmpExp2015Prior.txt' }, complete: true },
  { year: 2026, comp: { live: 'LAComp.txt' }, exp: { live: 'EmpExp2015.txt' }, complete: false, note: 'current year, refreshed weekly' },
];

async function download(url, dest) {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return buf.length;
}

const force = process.argv.includes('--force');
// Live files change weekly; always refresh those. Wayback snapshots are immutable.
for (const s of SOURCES) {
  for (const kind of ['comp', 'exp']) {
    const spec = s[kind];
    const dir = path.join(RAW, kind);
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, `${s.year}.txt`);
    const isLive = Boolean(spec.live);
    if (fs.existsSync(dest) && !isLive && !force) {
      console.log(`skip ${kind}/${s.year} (wayback, immutable)`);
      continue;
    }
    const url = isLive ? `${LIVE}/${spec.live}` : WB(spec.ts, spec.file);
    try {
      const bytes = await download(url, dest);
      fs.writeFileSync(`${dest.replace(/\.txt$/, '')}.meta.json`, JSON.stringify({
        year: s.year, source: isLive ? 'live' : `wayback:${spec.ts}`, file: spec.live || spec.file,
        complete: s.complete, note: s.note || null, fetchedAt: new Date().toISOString(), bytes,
      }, null, 2));
      console.log(`${kind}/${s.year}: ${bytes} bytes (${isLive ? 'live' : 'wayback ' + spec.ts})`);
    } catch (err) {
      console.error(`FAILED ${kind}/${s.year}: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, isLive ? 1000 : 4000)); // be polite to web.archive.org
  }
}
console.log('DONE');

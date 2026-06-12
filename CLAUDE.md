# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

## What This Is

**KLEC Watch** (klecwatch.com) — Kentucky lobbying tracker built on Kentucky Legislative
Ethics Commission public reports, 2015–present. Sibling site of KREF Watch
(krefwatch.com, `~/lt/kref-tracker`) — same design family (oxblood accent instead of
blue), same architecture (fetch → static JSON pipeline → Vite/React SPA → Amplify),
same AI-agent surface (llms.txt + skill.md + open JSON under /data/). Built 2026-06-11.

## Data sources (the whole acquisition story)

KLEC publishes flat files at `klec.ky.gov/Reports/Reports/` — only CURRENT + PRIOR year:
- `LAComp.txt` / `LACompPrior.txt` — "Legislative Agent Compensation": agent;period;employer;$ (semicolon CSV)
- `EmpExp2015.txt` / `...Prior.txt` — "Employer Expenses": employer;period;EMP AE;EMP RME;EMP EXP;LA COMP;TOTAL (no header row; column names from the PDF twin)
- `EmpExpNOB.txt` — same by industry ("nature of business") — gives the employer→industry map
- `lecbills<YYYY>.pdf` — "Bills Lobbied": per-employer free text incl. bill numbers (2025+ only; older year-stamped URLs 404)

**Historical years come from Wayback Machine snapshots**: a snapshot of the *Prior* file
captured in year Y+1 contains complete year Y. The per-year source map lives in
`scripts/fetch-klec.mjs`. Gaps: **2018 missing entirely** (no usable snapshot),
**2017 partial** (Q1/session-only snapshot). Wayback files are immutable — the fetcher
only re-downloads live files.

## Pipeline

`node scripts/fetch-klec.mjs` → `node scripts/build-data.mjs` → `public/data/`
(years.json, y/<year>/{summary,employers,agents,bills}.json, employers-index,
agents-index, kref-links.json). Employer normalization is the SAME module as
kref-tracker (`scripts/employer-normalize.mjs`, copied) — keys must stay comparable
across both sites because **kref-links.json** (KLEC employer → krefwatch election URL)
is built by reading `../kref-tracker/public/data/` at build time. Bills are extracted
from the PDF via pdftotext + regex; employer-name lines are matched against the exp
file's exact names.

## Refresh

Cron on this Mac: Mondays 11:45 local → `scripts/refresh-and-deploy.sh` (re-pulls live
files + bills/NOB, rebuilds, deploys). Logs: `logs/refresh.log`.

## Deploy (AWS Amplify, manual zip — no git hookup)

- App `d2ppwky1iiuq87` (us-east-1), branch `main`, custom domain klecwatch.com
  (Route 53 zone Z033499122KL2XB4ZXICM, registered 2026-06-11, auto-renew).
- `./deploy/deploy.sh` = build + prerender (~17K pages) + zip + create-deployment.
- **Amplify routing**: custom rules run BEFORE file serving and there's no subdirectory
  index resolution — the app carries explicit placeholder rules per route shape
  (`/y/<year>/employers/<slug>` → `.../index.html`, etc.) with `/<*> → /index.html
  404-200` last. New route shape in the prerenderer ⇒ add a rule via
  `aws amplify update-app --custom-rules`. (Same lesson as kref-tracker.)
- **Paul handles deploys** unless he explicitly says otherwise.

## Caveats to keep true (mirrored on About + llms.txt)

2018 gap; 2017 session-only; agent names filed "Last First" and flipped heuristically
for display; bills indexed only when numbered in the free text (topic prose not
indexed); `comp` = agent compensation, `other` = AE+RME+EXP per KLEC's own column
abbreviations; bills coverage 2025+ only.

## When stuck

Stop and ask Paul. Public site, Lexington Times name on it — don't invent data semantics.

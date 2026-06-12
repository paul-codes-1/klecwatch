# KLEC Watch

**klecwatch.com — Who lobbies Frankfort.**

A Kentucky legislative-lobbying tracker built on Kentucky Legislative Ethics Commission
(KLEC) public reports, 2015–present. Browse any year by employer, lobbyist, industry,
or bill (2025+). Sibling site of [KREF Watch](https://krefwatch.com) (campaign finance).
An independent project of [The Lexington Times](https://lexingtonky.news).

## Stack

Vite + React 18 + TypeScript (strict) + React Router v6. No backend — the SPA consumes
static JSON generated into `public/data/` by the data pipeline. No chart or UI
framework; tables, the monthly chart, and the decade-trend chart are hand-rolled SVG.

## Commands

```bash
npm install
npm run dev        # dev server on http://localhost:5174
npm run build      # tsc + vite build → dist/
npm run preview    # serve the production build locally
npm run test:unit  # Vitest unit suite (data utilities)
```

## Data pipeline

The data layer lives in `data/raw/` (fetched reports), `scripts/`, and `public/data/`
(generated JSON the app fetches). To refresh:

```bash
node scripts/fetch-klec.mjs   # pull KLEC public reports (live + archived snapshots)
node scripts/build-data.mjs   # normalize + aggregate → public/data/
```

Generated layout:

- `public/data/years.json` — year index with totals, `complete` flags, and `generatedAt`
  (shown in the footer). 2018 is missing entirely; 2017 is session-only.
- `public/data/y/<year>/summary.json` — per-year KPIs, top employers / lobbyists /
  industries, monthly series
- `public/data/y/<year>/employers.json` — every employer with comp/other/total, monthly
  series, lobbyists hired, and bills lobbied (2025+)
- `public/data/y/<year>/agents.json` — every lobbyist with clients and compensation
- `public/data/y/<year>/bills.json` — 2025 and 2026 only: bills → employers lobbying them
- `public/data/employers-index.json` / `agents-index.json` — cross-year totals
- `public/data/kref-links.json` — employers that also appear in KREF Watch
  campaign-finance data (powers the cross-link cards)

`public/data/` and `data/raw/` are intentionally untracked (see `.gitignore`); run the
pipeline before building a deployable artifact.

## Deploying

Deploys as static hosting on AWS Amplify. SPA rewrites are configured app-side via
`aws amplify update-app --custom-rules` (custom rules run before file serving — keep
`json|txt|md|svg` in the file-extension exclusion so `/data/**`, `/llms.txt`, and
`/skill.md` are served directly, with `/<*> → /index.html 404-200` last).

## Notes

- Employer normalization and agent name-flipping live exclusively in the pipeline; the
  SPA consumes pipeline-computed keys and slugs verbatim. `slugify` is shared with the
  KREF Watch repo so kref-links cross-site URLs line up.
- The open JSON under `/data/` is the whole machine-readable API (no backend);
  `public/llms.txt` and `public/skill.md` document it for AI agents.
- See `/about` in the app for full methodology and caveats (2018 gap, free-text bill
  extraction, name flipping).

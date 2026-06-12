// prerender.mjs — SEO layer for KLEC Watch. Run AFTER `vite build`.
// Same approach as kref-tracker: per-route static HTML with unique head metas,
// JSON-LD, and crawler-visible content inside #root (React replaces on mount).
// Amplify custom rules map each route shape to its index.html (see CLAUDE.md).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const DATA = path.join(DIST, 'data');
const BASE = 'https://klecwatch.com';

const rawTemplate = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
if (rawTemplate.includes('data-prerendered')) {
  console.error('dist/index.html was already prerendered — run `npm run build` first.');
  process.exit(1);
}
const template = rawTemplate
  .replace(/^\s*<meta\s+(name="(description|twitter:[^"]*)"|property="og:[^"]*")[\s\S]*?\/?>\n?/gm, '')
  .replace('</head>', '<meta name="generator" content="klec-tracker" data-prerendered>\n  </head>');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const slugify = (v) => String(v).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'unknown';
const billSlug = (b) => b.toLowerCase().replace(/\s+/g, '-');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), 'utf8'));

let pageCount = 0;
const sitemapUrls = [];

function writePage(route, { title, description, jsonLd, body, priority = 0.5 }) {
  const url = BASE + route;
  const head = [
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:site_name" content="KLEC Watch">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${BASE}/og-card.png">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    ...(jsonLd ? [`<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`] : []),
  ].join('\n    ');
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace('</head>', `    ${head}\n  </head>`);
  html = html.replace(/(<div id="root">)([\s\S]*?)(<\/div>)/, (_, o, _i, c) => `${o}${body}${c}`);
  const dir = route === '/' ? DIST : path.join(DIST, route.slice(1));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  sitemapUrls.push({ url, priority });
  pageCount++;
}

const crumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(url ? { item: BASE + url } : {}) })),
});
const linkList = (items) =>
  `<ul>${items.map(([href, text, extra]) => `<li><a href="${esc(href)}">${esc(text)}</a>${extra ? ` — ${esc(extra)}` : ''}</li>`).join('')}</ul>`;
const footerNote = `<p>Data: <a href="https://klec.ky.gov/Reports/Pages/Employers-and-Legislative-Agents.aspx">Kentucky Legislative Ethics Commission public reports</a>. KLEC Watch is an independent project of <a href="https://lexingtonky.news">The Lexington Times</a>. Sibling site: <a href="https://krefwatch.com">KREF Watch — Kentucky campaign finance</a>.</p>`;

const { years, generatedAt } = readJson('years.json');
const latest = years[0];

for (const y of years) {
  const year = y.year;
  const summary = readJson(`y/${year}/summary.json`);
  const employers = readJson(`y/${year}/employers.json`);
  const agents = readJson(`y/${year}/agents.json`);
  const partial = y.complete ? '' : ' (partial year)';

  const overviewBody = `
<header><h1>Kentucky lobbying — ${year}${esc(partial)}</h1>
<p>${esc(money(y.totalSpend))} in reported lobbying spending by ${y.employerCount.toLocaleString()} employers, including ${esc(money(y.totalComp))} paid to ${y.agentCount.toLocaleString()} registered legislative agents (lobbyists), per Kentucky Legislative Ethics Commission filings.${y.note ? ' Note: ' + esc(y.note) + '.' : ''}</p></header>
<h2>Top lobbying spenders</h2>
${linkList(summary.topEmployers.slice(0, 25).map((e) => [`/y/${year}/employers/${slugify(e.key)}`, e.name, money(e.total)]))}
<h2>Explore</h2>
${linkList([
    [`/y/${year}/employers`, `All ${year} lobbying employers`],
    [`/y/${year}/agents`, `${year} lobbyists`],
    ...(y.billCount > 0 ? [[`/y/${year}/bills`, `Bills lobbied in ${year}`]] : []),
    ...years.filter((o) => o.year !== year).map((o) => [`/y/${o.year}`, `Kentucky lobbying in ${o.year}`]),
    ['/about', 'About this data'],
  ])}
${footerNote}`;

  const overviewMeta = {
    title: `Kentucky Lobbying ${year} — Who Pays to Influence Frankfort | KLEC Watch`,
    description: `${money(y.totalSpend)} spent lobbying the Kentucky General Assembly in ${year}${partial} by ${y.employerCount.toLocaleString()} employers. Searchable KLEC data: every lobbyist, client, and dollar.`,
    jsonLd: crumbs([['KLEC Watch', '/'], [String(year), `/y/${year}`]]),
    body: overviewBody,
    priority: 0.9,
  };
  writePage(`/y/${year}`, overviewMeta);
  if (year === latest.year) {
    writePage('/', {
      ...overviewMeta,
      title: 'KLEC Watch — Who Lobbies Frankfort | Kentucky Lobbying Tracker',
      description: `Searchable Kentucky lobbying data from KLEC filings, 2015–present. ${money(y.totalSpend)} spent influencing the General Assembly in ${year} alone — every employer, lobbyist, and bill.`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: 'Kentucky legislative lobbying expenditures (KLEC filings), 2015–present',
        description: 'Lobbyist compensation, employer expenditures, and bills lobbied before the Kentucky General Assembly, aggregated from Kentucky Legislative Ethics Commission public reports.',
        url: BASE,
        isAccessibleForFree: true,
        license: `${BASE}/about`,
        creator: { '@type': 'Organization', name: 'The Lexington Times', url: 'https://lexingtonky.news' },
        distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${BASE}/data/years.json` }],
        temporalCoverage: '2015/2026',
        spatialCoverage: { '@type': 'Place', name: 'Kentucky, United States' },
        dateModified: generatedAt,
      },
      priority: 1.0,
    });
  }

  writePage(`/y/${year}/employers`, {
    title: `${year} Kentucky Lobbying Employers — Who Hires Lobbyists | KLEC Watch`,
    description: `All ${y.employerCount.toLocaleString()} organizations that lobbied the Kentucky General Assembly in ${year}${partial}, ranked by spending — ${summary.topEmployers.slice(0, 3).map((e) => e.name).join(', ')} and more.`,
    jsonLd: crumbs([['KLEC Watch', '/'], [String(year), `/y/${year}`], ['Employers', `/y/${year}/employers`]]),
    body: `<h1>${year} Kentucky lobbying employers</h1>
${linkList(employers.map((e) => [`/y/${year}/employers/${slugify(e.key)}`, e.name, money(e.total)]))}
<p><a href="/y/${year}">Back to ${year} overview</a></p>${footerNote}`,
    priority: 0.7,
  });

  for (const e of employers) {
    const s = slugify(e.key);
    writePage(`/y/${year}/employers/${s}`, {
      title: `${e.name} — Kentucky Lobbying Spending ${year} | KLEC Watch`,
      description: `${e.name} spent ${money(e.total)} lobbying the Kentucky General Assembly in ${year}${partial}, including ${money(e.comp)} in compensation to ${e.agents.length} lobbyist${e.agents.length === 1 ? '' : 's'}${e.bills.length ? `, lobbying ${e.bills.length} bills` : ''}. Per KLEC filings.`,
      jsonLd: crumbs([['KLEC Watch', '/'], [String(year), `/y/${year}`], ['Employers', `/y/${year}/employers`], [e.name, `/y/${year}/employers/${s}`]]),
      body: `<h1>${esc(e.name)} — Kentucky lobbying, ${year}</h1>
<p>${esc(e.name)}${e.industry ? ` (${esc(e.industry)})` : ''} reported ${esc(money(e.total))} in lobbying spending in ${year}${esc(partial)}: ${esc(money(e.comp))} in compensation to legislative agents and ${esc(money(e.other))} in other reported expenses.</p>
<h2>Lobbyists engaged</h2>
${linkList(e.agents.map((a) => [`/y/${year}/agents/${a.slug}`, a.name, money(a.comp)]))}
${e.bills.length ? `<h2>Bills lobbied</h2>${linkList(e.bills.map((b) => [`/y/${year}/bills/${billSlug(b)}`, b]))}` : ''}
<p><a href="/y/${year}/employers">All ${year} employers</a></p>${footerNote}`,
      priority: 0.6,
    });
  }

  writePage(`/y/${year}/agents`, {
    title: `${year} Kentucky Lobbyists — Registered Legislative Agents | KLEC Watch`,
    description: `All ${y.agentCount.toLocaleString()} registered legislative agents lobbying Frankfort in ${year}${partial}, ranked by compensation — ${summary.topAgents.slice(0, 3).map((a) => a.name).join(', ')} and more.`,
    jsonLd: crumbs([['KLEC Watch', '/'], [String(year), `/y/${year}`], ['Lobbyists', `/y/${year}/agents`]]),
    body: `<h1>${year} Kentucky lobbyists</h1>
${linkList(agents.map((a) => [`/y/${year}/agents/${a.slug}`, a.name, money(a.total)]))}
<p><a href="/y/${year}">Back to ${year} overview</a></p>${footerNote}`,
    priority: 0.7,
  });

  for (const a of agents) {
    writePage(`/y/${year}/agents/${a.slug}`, {
      title: `${a.name} — Kentucky Lobbyist Compensation ${year} | KLEC Watch`,
      description: `Lobbyist ${a.name} was paid ${money(a.total)} by ${a.clients.length} client${a.clients.length === 1 ? '' : 's'} to lobby the Kentucky General Assembly in ${year}${partial}, per KLEC filings.`,
      jsonLd: crumbs([['KLEC Watch', '/'], [String(year), `/y/${year}`], ['Lobbyists', `/y/${year}/agents`], [a.name, `/y/${year}/agents/${a.slug}`]]),
      body: `<h1>${esc(a.name)} — lobbying compensation, ${year}</h1>
<p>${esc(a.name)} was paid ${esc(money(a.total))} in ${year}${esc(partial)} by the following clients:</p>
${linkList(a.clients.map((c) => [`/y/${year}/employers/${slugify(c.key)}`, c.name, money(c.comp)]))}
<p><a href="/y/${year}/agents">All ${year} lobbyists</a></p>${footerNote}`,
      priority: 0.6,
    });
  }

  if (y.billCount > 0) {
    const bills = readJson(`y/${year}/bills.json`);
    writePage(`/y/${year}/bills`, {
      title: `Bills Lobbied in Kentucky, ${year} — ${y.billCount} Bills | KLEC Watch`,
      description: `Which Kentucky bills drew the most lobbying in ${year}: ${bills.slice(0, 4).map((b) => b.bill).join(', ')} and ${y.billCount - 4} more, with the employers lobbying each.`,
      jsonLd: crumbs([['KLEC Watch', '/'], [String(year), `/y/${year}`], ['Bills', `/y/${year}/bills`]]),
      body: `<h1>Bills lobbied in Kentucky, ${year}</h1>
${linkList(bills.map((b) => [`/y/${year}/bills/${billSlug(b.bill)}`, b.bill, `${b.employers.length} employers`]))}
<p><a href="/y/${year}">Back to ${year} overview</a></p>${footerNote}`,
      priority: 0.7,
    });
    for (const b of bills) {
      const s = billSlug(b.bill);
      writePage(`/y/${year}/bills/${s}`, {
        title: `${b.bill} (${year}) — Who Lobbied This Kentucky Bill | KLEC Watch`,
        description: `${b.employers.length} employer${b.employers.length === 1 ? '' : 's'} disclosed lobbying ${b.bill} in the ${year} Kentucky General Assembly: ${b.employers.slice(0, 3).map((e) => e.name).join(', ')}${b.employers.length > 3 ? ' and more' : ''}.`,
        jsonLd: crumbs([['KLEC Watch', '/'], [String(year), `/y/${year}`], ['Bills', `/y/${year}/bills`], [b.bill, `/y/${year}/bills/${s}`]]),
        body: `<h1>${esc(b.bill)} — lobbied in ${year}</h1>
<p>${b.employers.length} employers disclosed lobbying ${esc(b.bill)} before the Kentucky General Assembly in ${year}. Annual lobbying totals shown are each employer's full-year spending.</p>
${linkList(b.employers.map((e) => [`/y/${year}/employers/${slugify(e.key)}`, e.name, money(e.total)]))}
<p><a href="/y/${year}/bills">All ${year} bills</a> · <a href="https://apps.legislature.ky.gov/record/${String(year).slice(2)}rs/${s.replace(/-/g, '')}.html" rel="noopener">Bill text &amp; status at legislature.ky.gov</a></p>${footerNote}`,
        priority: 0.5,
      });
    }
  }
}

writePage('/about', {
  title: 'About KLEC Watch — Methodology & Data Sources | Kentucky Lobbying',
  description: 'How KLEC Watch aggregates Kentucky Legislative Ethics Commission lobbying reports: methodology, the 2018 data gap, bill extraction, and the open JSON API.',
  jsonLd: crumbs([['KLEC Watch', '/'], ['About', '/about']]),
  body: `<h1>About KLEC Watch</h1>
<p>KLEC Watch aggregates lobbying disclosures filed with the Kentucky Legislative Ethics Commission — agent compensation, employer expenses, and bills lobbied — 2015 to present. Historical years are reconstructed from Internet Archive snapshots (2018 is unavailable; 2017 covers the session only). An independent project of <a href="https://lexingtonky.news">The Lexington Times</a>. See <a href="/llms.txt">llms.txt</a> for the open JSON API.</p>
${linkList(years.map((o) => [`/y/${o.year}`, `Kentucky lobbying in ${o.year}`]))}`,
  priority: 0.8,
});

const today = (generatedAt || new Date().toISOString()).slice(0, 10);
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map(({ url, priority }) => `<url><loc>${esc(url)}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`).join('\n')}
</urlset>`, 'utf8');
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`, 'utf8');
console.log(`Prerendered ${pageCount} pages, sitemap with ${sitemapUrls.length} URLs.`);

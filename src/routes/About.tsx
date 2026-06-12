import { usePageMeta } from '../hooks/usePageMeta';

export default function About() {
  usePageMeta(
    'About & methodology | KLEC Watch',
    'How KLEC Watch aggregates Kentucky Legislative Ethics Commission lobbying reports: agent compensation vs other expenses, historical reconstruction from Internet Archive snapshots, the 2018 gap, bill extraction from free-text disclosures, and the open JSON data API.',
  );
  return (
    <div className="page container">
      <p className="kicker">Methodology &amp; disclosure</p>
      <h1 className="page-title">About KLEC Watch</h1>

      <div className="prose">
        <h2>What this is</h2>
        <p>
          KLEC Watch is a searchable aggregation of Kentucky legislative lobbying disclosures, 2015 to
          present, drawn from the Kentucky Legislative Ethics Commission’s public reports. It exists so
          reporters, researchers, and ordinary Kentuckians can follow lobbying money in Frankfort by
          year, employer, lobbyist, industry, and bill without paging through PDFs.
        </p>

        <h2>The data</h2>
        <p>Three KLEC report series feed the site:</p>
        <ul>
          <li>
            <strong>Legislative Agent Compensation</strong> — what each employer reported paying each
            registered lobbyist.
          </li>
          <li>
            <strong>Employer Expenses</strong> — each employer’s other reported lobbying expenses:
            receptions, events, advertising. Usually small next to compensation.
          </li>
          <li>
            <strong>Bills Lobbied</strong> — bill numbers extracted from employers’ free-text
            disclosures (2025 onward).
          </li>
        </ul>
        <p>
          “Total spend” throughout the site is compensation plus other expenses, as reported to KLEC.
          Current-year data is refreshed from KLEC’s live reports; historical years were reconstructed
          from Internet Archive snapshots of the same reports.
        </p>

        <h2>Gaps in the record</h2>
        <ul>
          <li>
            <strong>2018 is missing entirely</strong> — no usable archived snapshot of that year’s
            reports survives. The decade chart shows it as a hole, on purpose.
          </li>
          <li>
            <strong>2017 is session-only</strong> — the surviving snapshot covers the first quarter
            (the 2017 legislative session), so its totals undercount the year.
          </li>
          <li>
            <strong>The current year is in progress</strong> — totals grow as KLEC filing periods
            close. Partial years carry a muted badge wherever they appear.
          </li>
        </ul>

        <h2>“Legislative agent” = lobbyist</h2>
        <p>
          KLEC’s statutory term for a lobbyist is “legislative agent.” This site says “lobbyist”
          everywhere because that’s what they are; the underlying data and the JSON API keep KLEC’s
          <code>agent</code> naming.
        </p>

        <h2>Caveats — read before you publish</h2>
        <ul>
          <li>
            <strong>Names were flipped heuristically.</strong> Agents file as Last-First
            (“Babbage Robert A”); the pipeline flips them to First-Last. Compound surnames can come out
            wrong — check the spelling against KLEC originals before publication.
          </li>
          <li>
            <strong>Bills come from free text.</strong> Employers describe what they lobbied in prose;
            only explicit bill numbers (“HB 500”) are indexed. An employer that wrote “opposed the
            sports-wagering bill” without a number won’t show on that bill’s page. Bill links to the
            LRC are best-effort and assume the regular session.
          </li>
          <li>
            <strong>Employer spellings are normalized heuristically</strong> so one employer’s filings
            group together across years; the pipeline’s canonical key is what links pages.
          </li>
          <li>
            <strong>Filings lag.</strong> KLEC reporting periods close on a schedule; recent months are
            incomplete until the next period posts.
          </li>
          <li>
            Amounts are as reported by employers and agents — KLEC publishes them without audit.
            Verify against the{' '}
            <a href="https://klec.ky.gov/Reports/Pages/default.aspx" rel="noopener">
              KLEC originals
            </a>{' '}
            before publication.
          </li>
        </ul>

        <h2>Lobbying vs campaign money</h2>
        <p>
          Lobbying spend (this site) and campaign contributions are different rivers. Our sibling site{' '}
          <a href="https://krefwatch.com" rel="noopener">
            KREF Watch
          </a>{' '}
          tracks Kentucky campaign finance; where an employer here also shows up in KREF campaign-finance
          data, its page carries a cross-link to the campaign-giving side of the story.
        </p>

        <h2>For AI agents &amp; developers</h2>
        <p>
          The entire site is{' '}
          <a href="https://github.com/paul-codes-1/klecwatch" rel="noopener">
            open source on GitHub
          </a>{' '}
          — data pipeline, frontend, and deploy scripts. There is no backend — the open JSON under{' '}
          <code>/data/</code> is the whole machine-readable API. It’s static, CORS-open, no auth, no
          key:
        </p>
        <ul>
          <li>
            <a href="/data/years.json">/data/years.json</a> — index of covered years with totals and
            completeness flags.
          </li>
          <li>
            <code>/data/y/&lt;year&gt;/summary.json</code> — KPIs, top employers / lobbyists /
            industries, monthly series.
          </li>
          <li>
            <code>/data/y/&lt;year&gt;/employers.json</code>, <code>agents.json</code>,{' '}
            <code>bills.json</code> (2025+ only) — full per-year rollups.
          </li>
          <li>
            <a href="/data/employers-index.json">/data/employers-index.json</a> /{' '}
            <a href="/data/agents-index.json">/data/agents-index.json</a> — cross-year totals for every
            employer and lobbyist.
          </li>
          <li>
            <a href="/data/kref-links.json">/data/kref-links.json</a> — employers that also appear in
            KREF Watch campaign-finance data.
          </li>
        </ul>
        <p>
          Start with <a href="/llms.txt">llms.txt</a> (the full data contract) and{' '}
          <a href="/skill.md">skill.md</a> (a task-oriented guide for AI agents).
        </p>

        <h2>Who runs this</h2>
        <p>
          KLEC Watch is an independent project of{' '}
          <a href="https://lexingtonky.news" rel="noopener">
            The Lexington Times
          </a>{' '}
          and is not affiliated with the Kentucky Legislative Ethics Commission. Questions, corrections,
          tips: <a href="mailto:editor@lexingtonky.news">editor@lexingtonky.news</a>.
        </p>
      </div>
    </div>
  );
}

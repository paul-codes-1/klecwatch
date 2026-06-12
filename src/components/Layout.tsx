import type { ChangeEvent } from 'react';
import { Link, NavLink, Outlet, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useYears } from '../context/YearsContext';
import { formatLongDate } from '../lib/format';
import type { YearMeta } from '../lib/types';

/**
 * Where to land when switching years, preserving the current view type.
 * Detail pages fall back to their list view; the bills tab falls back to the
 * overview when the target year has no bill disclosures.
 */
function switchTarget(pathname: string, target: YearMeta): string {
  const match = matchPath('/y/:year/*', pathname);
  const rest = match?.params['*'] ?? '';
  const [section] = rest.split('/').filter(Boolean);
  if (section === 'employers') return `/y/${target.year}/employers`;
  if (section === 'agents') return `/y/${target.year}/agents`;
  if (section === 'bills') return target.billCount > 0 ? `/y/${target.year}/bills` : `/y/${target.year}`;
  return `/y/${target.year}`;
}

export default function Layout() {
  const { index, years, defaultYear, byYear } = useYears();
  const location = useLocation();
  const navigate = useNavigate();

  const match = matchPath('/y/:year/*', location.pathname) ?? matchPath('/y/:year', location.pathname);
  const urlYear = match?.params.year ? Number(match.params.year) : undefined;
  const currentMeta = (urlYear !== undefined ? byYear.get(urlYear) : undefined) ?? defaultYear;
  const currentYear = currentMeta.year;

  const onSwitch = (event: ChangeEvent<HTMLSelectElement>) => {
    const target = byYear.get(Number(event.target.value));
    if (target) navigate(switchTarget(location.pathname, target));
  };

  return (
    <>
      <header>
        <div className="masthead container">
          <div>
            <Link to="/" className="wordmark" aria-label="KLEC Watch home">
              <span className="wordmark-block">KLEC</span>
              <span className="wordmark-rest">Watch</span>
            </Link>
            <span className="tagline">Who lobbies Frankfort</span>
          </div>
          <div className="masthead-right">
            <label className="switcher-label" htmlFor="year-switcher">
              Year
            </label>
            <select id="year-switcher" className="year-switcher" value={currentYear} onChange={onSwitch}>
              {years.map((y) => (
                <option key={y.year} value={y.year}>
                  {y.year}
                  {y.complete ? '' : ' — partial'}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="site-nav-wrap">
          <nav className="site-nav container" aria-label="Primary">
            {/* "/" renders the latest year's overview directly, so the
                Overview tab is also active on the homepage. */}
            <NavLink
              to={`/y/${currentYear}`}
              end
              className={({ isActive }) => (isActive || location.pathname === '/' ? 'active' : '')}
            >
              Overview
            </NavLink>
            <NavLink
              to={`/y/${currentYear}/employers`}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Employers
            </NavLink>
            <NavLink to={`/y/${currentYear}/agents`} className={({ isActive }) => (isActive ? 'active' : '')}>
              Lobbyists
            </NavLink>
            {currentMeta.billCount > 0 && (
              <NavLink to={`/y/${currentYear}/bills`} className={({ isActive }) => (isActive ? 'active' : '')}>
                Bills
              </NavLink>
            )}
            <NavLink to="/about" className={({ isActive }) => (isActive ? 'active' : '')}>
              About
            </NavLink>
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>
            Data: Kentucky Legislative Ethics Commission public records. KLEC Watch is an independent
            project of <a href="https://lexingtonky.news">The Lexington Times</a> and is not affiliated
            with the Commission. Data refreshed periodically; filings may lag.
          </p>
          <p>
            Campaign finance: <a href="https://krefwatch.com">KREF Watch</a> — who funds Kentucky
            politics, from the same newsroom.
          </p>
          <p className="footer-meta">
            Data generated {formatLongDate(index.generatedAt.slice(0, 10))} ·{' '}
            <Link to="/about">Methodology &amp; caveats</Link>
          </p>
          <p className="footer-meta">
            For AI agents: <a href="/llms.txt">llms.txt</a> · <a href="/skill.md">skill.md</a> ·{' '}
            <a href="/data/years.json">JSON data</a> ·{' '}
            <a href="https://github.com/paul-codes-1/klecwatch" rel="noopener">
              Open source on GitHub
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}

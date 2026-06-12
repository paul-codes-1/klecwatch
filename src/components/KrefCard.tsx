import type { KrefLink } from '../lib/types';
import { formatMoney, formatMonthYear } from '../lib/format';
import { slugify } from '../lib/utils';

/**
 * Cross-link card to the sibling site: campaign giving by people and PACs
 * tied to this employer, from KREF Watch campaign-finance data. The slug
 * convention is shared with the kref repo (same slugify util).
 */
export default function KrefCard({ employerKey, name, link }: { employerKey: string; name: string; link: KrefLink }) {
  const href = `https://krefwatch.com/e/${link.date}/employers/${slugify(employerKey)}`;
  return (
    <aside className="kref-card">
      <span className="kref-card-kicker">Campaign giving · KREF Watch</span>
      <p className="kref-card-body">
        People and PACs tied to {name} gave{' '}
        <span className="money">{formatMoney(link.total)}</span> in the {formatMonthYear(link.date)}{' '}
        election.
      </p>
      <a className="kref-card-link" href={href} rel="noopener">
        See who, on KREF Watch →
      </a>
    </aside>
  );
}

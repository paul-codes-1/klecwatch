import type { YearMeta } from '../lib/types';

/**
 * Muted "partial year" badge for years where complete:false
 * (2017 = session-only snapshot, 2026 = in progress).
 */
export default function PartialYearBadge({ meta }: { meta: YearMeta }) {
  if (meta.complete) return null;
  return (
    <span className="tag tag-partial" title={meta.note ?? undefined}>
      Partial year
    </span>
  );
}

import { Link } from 'react-router-dom';
import { useYears } from '../context/YearsContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function UnknownYear({ year }: { year: number | string }) {
  const { defaultYear, index } = useYears();
  usePageMeta('Year not covered | KLEC Watch');
  return (
    <div className="page container">
      <p className="kicker">Not found</p>
      <h1 className="page-title">No data for {year}</h1>
      <p className="page-sub">
        KLEC Watch covers 2015–{defaultYear.year}, with gaps ({index.gaps}).{' '}
        <Link to="/" style={{ textDecoration: 'underline' }}>
          Go to the latest year →
        </Link>
      </p>
    </div>
  );
}

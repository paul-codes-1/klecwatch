import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { YearsProvider } from './context/YearsContext';
import Layout from './components/Layout';
import { LoadingNote } from './components/Status';

const Overview = lazy(() => import('./routes/Overview'));
const Employers = lazy(() => import('./routes/Employers'));
const EmployerDetail = lazy(() => import('./routes/EmployerDetail'));
const Agents = lazy(() => import('./routes/Agents'));
const AgentDetail = lazy(() => import('./routes/AgentDetail'));
const Bills = lazy(() => import('./routes/Bills'));
const BillDetail = lazy(() => import('./routes/BillDetail'));
const About = lazy(() => import('./routes/About'));
const NotFound = lazy(() => import('./routes/NotFound'));

export default function App() {
  return (
    <YearsProvider>
      <Routes>
        <Route element={<Layout />}>
          {/* "/" renders the latest year's overview directly —
              a first-class canonical homepage, not a redirect. */}
          <Route path="/" element={wrap(<Overview />)} />
          <Route path="/about" element={wrap(<About />)} />
          <Route path="/y/:year" element={wrap(<Overview />)} />
          <Route path="/y/:year/employers" element={wrap(<Employers />)} />
          <Route path="/y/:year/employers/:key" element={wrap(<EmployerDetail />)} />
          <Route path="/y/:year/agents" element={wrap(<Agents />)} />
          <Route path="/y/:year/agents/:slug" element={wrap(<AgentDetail />)} />
          <Route path="/y/:year/bills" element={wrap(<Bills />)} />
          <Route path="/y/:year/bills/:billSlug" element={wrap(<BillDetail />)} />
          <Route path="*" element={wrap(<NotFound />)} />
        </Route>
      </Routes>
    </YearsProvider>
  );
}

function RouteFallback() {
  return (
    <div className="page container">
      <LoadingNote />
    </div>
  );
}

function wrap(element: JSX.Element) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import ReportCard from '../components/ReportCard.jsx';
import { EmptyState, ErrorBox, PageHeader, SkeletonRows } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReports } from '../lib/useReports.js';

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'all', label: 'All' },
];

export default function Activity() {
  const { today, me } = useApp();
  const [scope, setScope] = useState('today');
  const [max, setMax] = useState(20);
  const { reports, error, hasMore } = useReports({ scope, today, max });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Group activity" subtitle="Read what everyone learned, and cheer each other on." />

      <div className="flex gap-2" role="tablist" aria-label="Show reports from">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={scope === t.id}
            onClick={() => {
              setScope(t.id);
              setMax(20);
            }}
            className={`min-h-[40px] rounded-full px-4 text-[13px] font-semibold ${
              scope === t.id ? 'bg-navy text-white' : 'border border-[#D5DCE8] bg-white text-ink-soft'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ErrorBox>{error}</ErrorBox>

      {reports === null ? (
        <SkeletonRows rows={3} />
      ) : reports.length === 0 ? (
        <EmptyState
          icon="activity"
          title={scope === 'today' ? 'Nobody has checked in yet today' : 'No reports yet'}
          action={!me?.stats.checkedInToday && <Link to="/check-in" className="btn-done text-sm">Check in now</Link>}
        >
          Reports appear here as soon as members submit them.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} showDate={scope !== 'today'} />
          ))}
        </div>
      )}

      {hasMore && (
        <button type="button" className="btn-outline mx-auto" onClick={() => setMax((m) => m + 20)}>
          Show more
        </button>
      )}
    </div>
  );
}

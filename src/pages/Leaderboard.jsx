import { Link } from 'react-router-dom';
import { Avatar, EmptyState, PageHeader, PageLoader } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { rankMembers } from '../lib/stats.js';
import { formatHours } from '../lib/format.js';

export default function Leaderboard() {
  const { members } = useApp();
  if (!members) return <PageLoader />;

  const rows = rankMembers(members);
  const totals = rows.reduce(
    (acc, r) => ({ days: acc.days + r.stats.totalStudyDays, minutes: acc.minutes + r.stats.totalMinutes }),
    { days: 0, minutes: 0 }
  );
  const anyActivity = totals.days > 0;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <PageHeader title="Leaderboard" subtitle="Ranked by days studied. Every day counts, and we're all in this together." />

      <section className="grid grid-cols-3 gap-2 rounded-2xl bg-navy p-4 text-white">
        <div>
          <p className="text-xl font-extrabold">{totals.days}</p>
          <p className="text-xs text-navy-300">group study days</p>
        </div>
        <div>
          <p className="text-xl font-extrabold">{formatHours(totals.minutes)}</p>
          <p className="text-xs text-navy-300">group hours</p>
        </div>
        <div>
          <p className="text-xl font-extrabold text-[#6EE7A0]">{rows.length}</p>
          <p className="text-xs text-navy-300">members</p>
        </div>
      </section>

      {!anyActivity ? (
        <EmptyState icon="ranks" title="No study days yet">
          The leaderboard fills up as members check in.
        </EmptyState>
      ) : (
        <section className="card overflow-hidden">
          <div className="flex justify-between border-b border-[#EEF1F6] bg-[#F8FAFD] px-4 py-2.5 text-[11px] font-bold tracking-wider text-ink-muted">
            <span>MEMBER</span>
            <span>STUDY DAYS</span>
          </div>
          <ol>
            {rows.map((r) => (
              <li key={r.id} className={`border-b border-[#EEF1F6] last:border-0 ${r.isMe ? 'bg-[#F1F5FD]' : ''}`}>
                <Link to={r.isMe ? '/profile' : `/members/${r.id}`} className="flex items-center gap-3 px-4 py-3">
                  <span className={`w-6 text-center text-sm font-bold ${r.rank === 1 ? 'text-[#B7791F]' : r.isMe ? 'text-brand' : 'text-ink-muted'}`}>
                    {r.rank}
                  </span>
                  <Avatar name={r.name} me={r.isMe} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-semibold">
                      {r.name}
                      {r.isMe && <span className="ml-1.5 text-xs font-medium text-brand">you</span>}
                    </span>
                    <span className="flex gap-3 text-xs text-ink-muted">
                      <span>{r.stats.currentStreak}-day streak</span>
                      <span>{formatHours(r.stats.totalMinutes)} hrs</span>
                    </span>
                  </div>
                  <span className="text-lg font-extrabold">{r.stats.totalStudyDays}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

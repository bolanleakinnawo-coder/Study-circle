import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import AdminPanel from '../components/AdminPanel.jsx';
import { Avatar, EmptyState, ErrorBox, PageLoader, SkeletonRows, Spinner } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReports } from '../lib/useReports.js';
import { addDays, shortDate } from '../lib/dates.js';
import { formatDuration, formatHours } from '../lib/format.js';
import { friendlyError, signOut } from '../lib/api.js';

function Stat({ value, label, dark }) {
  return (
    <div className={`rounded-xl px-3 py-2.5 ${dark ? 'bg-navy text-white' : 'bg-white shadow-card'}`}>
      <p className="text-lg font-extrabold leading-tight tracking-tight">{value}</p>
      <p className={`text-[11px] font-medium ${dark ? 'text-navy-300' : 'text-ink-muted'}`}>{label}</p>
    </div>
  );
}

export default function Profile() {
  const { id } = useParams();
  const { user, members, membersById, today, isAdmin } = useApp();
  const memberId = id || user.uid;
  const member = membersById.get(memberId);
  const isMe = memberId === user.uid;
  const { reports, error } = useReports({ scope: 'member', memberId, today });
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  if (!members) return <PageLoader />;
  if (!member) return <EmptyState title="Member not found">This person may have left the group.</EmptyState>;

  const s = member.stats;
  const calendar = Array.from({ length: 28 }, (_, i) => {
    const date = addDays(today, i - 27);
    return { date, done: Boolean(member.days[date]), rest: Boolean(member.rests?.[date]) && !member.days[date] };
  });
  const joined = member.joinedAt?.toDate?.();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <header className="flex items-center gap-4">
        <Avatar name={member.name} me={isMe} size={60} />
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-extrabold tracking-tight">{member.name}</h1>
          <p className="text-[13px] text-ink-muted">
            {member.role === 'admin' ? 'Group admin · ' : ''}
            {joined ? `Joined ${joined.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Member'}
          </p>
        </div>
      </header>

      <section aria-label="Statistics" className="grid grid-cols-3 gap-2.5">
        <Stat dark value={s.currentStreak} label="Current streak" />
        <Stat value={s.longestStreak} label="Longest streak" />
        <Stat value={formatHours(s.totalMinutes)} label="Study hours" />
        <Stat value={s.totalStudyDays} label="Study days" />
        <Stat value={s.totalReports} label="Reports" />
        <Stat value={s.totalStudyDays ? formatDuration(Math.round(s.totalMinutes / s.totalStudyDays)) : '–'} label="Daily average" />
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-bold">Last 4 weeks</h2>
          <span className="flex items-center gap-3 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-done" /> checked in</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#F6C77D]" /> rest day</span>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {calendar.map((d) => (
            <div
              key={d.date}
              title={`${shortDate(d.date)}: ${d.done ? 'checked in' : d.rest ? 'rest day' : 'no check-in'}`}
              className={`aspect-square max-h-10 rounded-md ${d.done ? 'bg-done' : d.rest ? 'bg-[#F6C77D]' : 'bg-line'} ${d.date === today ? 'ring-2 ring-brand ring-offset-1' : ''}`}
            />
          ))}
        </div>
      </section>

      <section className="card px-4 pb-2 pt-4">
        <h2 className="text-[15px] font-bold">Study history</h2>
        <ErrorBox>{error}</ErrorBox>
        {reports === null ? (
          <div className="py-3"><SkeletonRows rows={3} /></div>
        ) : reports.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">No reports yet.</p>
        ) : (
          <ul>
            {reports.map((r) => (
              <li key={r.id} className="border-b border-[#EEF1F6] last:border-0">
                <Link to={`/reports/${r.id}`} className="flex items-center gap-3 py-3">
                  <div className="flex w-11 flex-col items-center">
                    <span className="text-[10px] font-bold uppercase text-ink-muted">{shortDate(r.studyDate).split(' ')[1]}</span>
                    <span className="text-lg font-extrabold leading-tight">{shortDate(r.studyDate).split(' ')[0]}</span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold">{r.topic}</span>
                    <span className="truncate text-xs text-ink-muted">
                      {r.course} · {formatDuration(r.duration)}
                    </span>
                  </div>
                  <Icon name="chevron" size={18} className="text-[#8C96B0]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isMe && (
        <>
          <InstallPrompt alwaysShowGuide />
          {isAdmin && <AdminPanel />}
          <ErrorBox>{logoutError}</ErrorBox>
          <button
            type="button"
            disabled={loggingOut}
            onClick={async () => {
              setLoggingOut(true);
              try {
                await signOut();
              } catch (err) {
                setLogoutError(friendlyError(err));
                setLoggingOut(false);
              }
            }}
            className="btn border border-[#F1C4C4] bg-white text-[#B42318] hover:bg-red-50"
          >
            {loggingOut ? <Spinner /> : <Icon name="logout" size={18} />}
            Log out
          </button>
        </>
      )}
    </div>
  );
}

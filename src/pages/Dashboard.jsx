import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import StatStrip from '../components/StatStrip.jsx';
import { Avatar, EmptyState, ErrorBox, PageLoader, SkeletonRows } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReports } from '../lib/useReports.js';
import { friendlyError, restoreStreak } from '../lib/api.js';
import { firstName, formatDuration } from '../lib/format.js';
import { greeting, longDate, timeOfDay } from '../lib/dates.js';
import { quoteFor } from '../lib/quotes.js';

function RestoreCard({ me }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const n = me.stats.streakToRestore;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-[#F5D9A8] bg-[#FFF8EC] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDEBC8] text-[#B45309]">
          <Icon name="flame" size={20} />
        </div>
        <div>
          <p className="font-bold text-[#7C3F06]">You missed yesterday</p>
          <p className="text-[13px] leading-relaxed text-[#8A4B0F]">
            Use your weekly rest day to keep your {n}-day streak. You get one every 7 days, and it doesn't count as a study day.
          </p>
        </div>
      </div>
      {error && <p className="text-[13px] font-medium text-red-700">{error}</p>}
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await restoreStreak(me.id);
          } catch (err) {
            setError(friendlyError(err));
          } finally {
            setBusy(false);
          }
        }}
        className="btn bg-[#B45309] text-sm text-white hover:bg-[#92400E]"
      >
        {busy ? 'Restoring…' : `Restore my ${n}-day streak`}
      </button>
    </section>
  );
}

function TodayCard({ myReport }) {
  if (myReport) {
    return (
      <section className="flex flex-col gap-3 rounded-2xl border border-[#BFE8CF] bg-done-bg p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-done text-white">
            <Icon name="check" size={20} strokeWidth={2.6} />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-done-dark">Today's check-in complete</p>
            <p className="truncate text-[13px] text-[#2E6B45]">
              {myReport.course} · {myReport.topic} · {formatDuration(myReport.duration)}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Link to={`/reports/${myReport.id}`} className="btn-done whitespace-nowrap px-2 text-[13px]">
            View today's report
          </Link>
          <Link to="/check-in" className="btn whitespace-nowrap border border-done-line bg-white px-2 text-[13px] text-done-dark">
            Edit today's report
          </Link>
        </div>
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-navy p-4 text-white">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-700 text-[#7FB2FF]">
          <Icon name="doc" size={20} />
        </div>
        <div>
          <p className="font-bold">You haven't checked in today</p>
          <p className="text-[13px] text-navy-300">Write what you learned to keep your streak going.</p>
        </div>
      </div>
      <Link to="/check-in" className="btn-done text-sm">
        <Icon name="plus" size={18} strokeWidth={2.4} />
        Check in now
      </Link>
    </section>
  );
}

export default function Dashboard() {
  const { me, members, today } = useApp();
  const { reports, error } = useReports({ scope: 'today', today });

  if (!me || !members) return <PageLoader />;

  const byUser = new Map((reports || []).map((r) => [r.userId, r]));
  const myReport = byUser.get(me.id);
  const rows = members
    .map((m) => ({ ...m, report: byUser.get(m.id) }))
    .sort((a, b) => Number(!!b.report) - Number(!!a.report) || Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name));
  const doneCount = rows.filter((r) => r.report).length;
  const pct = members.length ? Math.round((doneCount / members.length) * 100) : 0;

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-1">
        <p className="text-[13px] font-medium text-ink-muted">{longDate(today)}</p>
        <h1 className="text-[22px] font-extrabold leading-tight tracking-tight md:text-[26px]">
          {greeting()}, {firstName(me.name)}
        </h1>
        <p className="text-sm leading-relaxed text-ink-soft">{quoteFor(today)}</p>
      </section>

      {me.stats.canRestore && <RestoreCard me={me} />}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <TodayCard myReport={myReport} />
        <StatStrip stats={me.stats} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="card flex flex-col gap-3 p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold">Today's check-ins</h2>
            <span className="text-[13px] font-semibold text-done">
              {doneCount} of {members.length} done
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Group check-ins today">
            <div className="h-full rounded-full bg-done transition-all" style={{ width: `${pct}%` }} />
          </div>
          <ErrorBox>{error}</ErrorBox>
          {reports === null ? (
            <SkeletonRows rows={4} />
          ) : (
            <ul className="flex flex-col">
              {rows.map((m) => {
                const inner = (
                  <>
                    <Avatar name={m.name} done={!!m.report} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-semibold">
                        {m.name}
                        {m.isMe && <span className="ml-1 text-[13px] font-medium text-ink-muted">(you)</span>}
                      </span>
                      <span className="truncate text-xs text-ink-muted">
                        {m.report ? `${m.report.course} · ${m.report.topic}` : 'Not checked in yet'}
                      </span>
                    </div>
                    <span className={m.report ? 'chip-done' : 'chip-pending'}>{m.report ? 'Completed' : 'Pending'}</span>
                    <span className={`w-14 text-right text-[13px] ${m.report ? 'font-semibold' : 'text-ink-faint'}`}>
                      {m.report ? formatDuration(m.report.duration) : '–'}
                    </span>
                  </>
                );
                return (
                  <li key={m.id} className="border-b border-[#EEF1F6] last:border-0">
                    {m.report ? (
                      <Link to={`/reports/${m.report.id}`} className="flex items-center gap-3 py-2.5 hover:bg-page/60">
                        {inner}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 py-2.5">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold">Today's group activity</h2>
            <Link to="/activity" className="text-[13px] font-semibold text-brand">
              View all
            </Link>
          </div>
          {reports === null ? (
            <SkeletonRows rows={2} />
          ) : reports.length === 0 ? (
            <EmptyState
              icon="activity"
              title="No reports yet today"
              action={!myReport && <Link to="/check-in" className="btn-done text-sm">Be the first to check in</Link>}
            >
              When someone checks in, their report shows up here.
            </EmptyState>
          ) : (
            reports.slice(0, 6).map((r) => {
              const author = members.find((m) => m.id === r.userId);
              return (
                <Link key={r.id} to={`/reports/${r.id}`} className="card flex gap-3 p-3.5 hover:shadow-md">
                  <Avatar name={author?.name || '?'} me={r.userId === me.id} size={36} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{author?.name || 'Former member'}</span>
                      <span className="shrink-0 text-xs text-ink-faint">{timeOfDay(r.createdAt)}</span>
                    </div>
                    <span className="truncate text-[13px] text-[#2F3B5C]">
                      {r.course} · {r.topic}
                    </span>
                    <span className="text-xs text-ink-muted">{formatDuration(r.duration)} studied</span>
                  </div>
                </Link>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { Avatar } from './ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { formatDuration } from '../lib/format.js';
import { shortDate, timeOfDay } from '../lib/dates.js';
import { friendlyError, toggleWellDone } from '../lib/api.js';

export function WellDoneButton({ report }) {
  const { user } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isMine = report.userId === user.uid;
  const count = report.reactedBy.length;
  const mine = report.reactedBy.includes(user.uid);

  if (isMine) {
    return (
      <span className="flex items-center gap-1.5 text-[13px] text-ink-muted">
        <Icon name="thumb" size={16} className={count ? 'text-done' : ''} />
        {count ? `${count} encouraged you` : 'No reactions yet'}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        disabled={busy}
        aria-pressed={mine}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await toggleWellDone(report.id, user.uid, mine);
          } catch (err) {
            setError(friendlyError(err));
          } finally {
            setBusy(false);
          }
        }}
        className={`flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition ${
          mine ? 'border-done-line bg-done-bg text-done-dark' : 'border-[#D5DCE8] bg-white text-ink-soft hover:bg-page'
        }`}
      >
        <Icon name="thumb" size={16} strokeWidth={2.2} />
        Well done{count ? ` · ${count}` : ''}
      </button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </span>
  );
}

export default function ReportCard({ report, showDate = false, clamp = true }) {
  const { membersById, user } = useApp();
  const author = membersById.get(report.userId);
  const isMine = report.userId === user.uid;
  const edited = report.updatedAt && report.createdAt && report.updatedAt - report.createdAt > 60000;

  return (
    <article className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <Avatar name={author?.name || '?'} me={isMine} size={40} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15px] font-bold">
            {author?.name || 'Former member'}
            {isMine && <span className="ml-1 text-[13px] font-medium text-ink-muted">(you)</span>}
          </span>
          <span className="text-xs text-ink-muted">
            {showDate ? shortDate(report.studyDate) : 'Today'} · {timeOfDay(report.createdAt)}
            {edited ? ' · edited' : ''}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-done-soft px-2.5 py-1 text-xs font-bold text-done-dark">
          {formatDuration(report.duration)}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand-dark">{report.course}</span>
        <span className="text-[14px] font-semibold text-ink-soft">{report.topic}</span>
      </div>

      <p className={`whitespace-pre-line text-[14px] leading-relaxed text-[#2F3B5C] ${clamp ? 'line-clamp-4' : ''}`}>
        {report.summary}
      </p>

      {report.difficulties && (
        <div className="rounded-xl bg-[#FFF6E8] px-3 py-2.5">
          <p className="text-[11px] font-bold tracking-wide text-[#9A4A07]">FOUND DIFFICULT</p>
          <p className={`mt-0.5 whitespace-pre-line text-[13px] leading-relaxed text-[#5C3A10] ${clamp ? 'line-clamp-3' : ''}`}>
            {report.difficulties}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF1F6] pt-3">
        <WellDoneButton report={report} />
        {clamp && (
          <Link to={`/reports/${report.id}`} className="py-2 text-[13px] font-semibold text-brand">
            Read full report
          </Link>
        )}
      </div>
    </article>
  );
}

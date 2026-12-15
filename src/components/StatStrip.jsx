import Icon from './Icon.jsx';
import { formatHours } from '../lib/format.js';

/** Compact row of the four personal stats. */
export default function StatStrip({ stats }) {
  const items = [
    { icon: 'flame', value: stats.currentStreak, unit: stats.currentStreak === 1 ? 'day' : 'days', label: 'Streak', accent: true },
    { icon: 'calendar', value: stats.totalStudyDays, label: 'Study days' },
    { icon: 'clock', value: formatHours(stats.totalMinutes), unit: 'h', label: 'Hours' },
    { icon: 'doc', value: stats.totalReports, label: 'Reports' },
  ];
  return (
    <section aria-label="Your statistics" className="card grid grid-cols-4 divide-x divide-line overflow-hidden">
      {items.map((it) => (
        <div key={it.label} className={`flex flex-col items-center justify-center gap-0.5 px-1 py-3 ${it.accent ? 'bg-navy text-white' : ''}`}>
          <Icon name={it.icon} size={16} className={it.accent ? 'text-[#FFB86B]' : 'text-brand'} />
          <div className="mt-0.5 flex items-baseline gap-0.5">
            <span className="text-lg font-extrabold leading-tight tracking-tight">{it.value}</span>
            {it.unit && <span className={`text-[11px] ${it.accent ? 'text-navy-300' : 'text-ink-muted'}`}>{it.unit}</span>}
          </div>
          <span className={`text-[11px] font-medium ${it.accent ? 'text-navy-300' : 'text-ink-muted'}`}>{it.label}</span>
        </div>
      ))}
    </section>
  );
}

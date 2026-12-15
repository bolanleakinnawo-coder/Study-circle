import { Link, NavLink, Outlet } from 'react-router-dom';
import Icon from './Icon.jsx';
import { Avatar } from './ui.jsx';
import InstallPrompt from './InstallPrompt.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useOnline } from '../lib/hooks.js';

const NAV = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/activity', label: 'Activity', icon: 'activity' },
  { to: '/check-in', label: 'Check in', icon: 'plus', primary: true },
  { to: '/leaderboard', label: 'Ranks', icon: 'ranks' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

const SIDEBAR = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/check-in', label: 'Daily check-in', icon: 'plus' },
  { to: '/activity', label: 'Group activity', icon: 'activity' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'ranks' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

export function Logo({ dark = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className={`flex h-8 w-8 items-center justify-center rounded-[10px] ${dark ? 'bg-navy-700' : 'bg-navy'}`}>
        <Icon name="logo" size={17} strokeWidth={2.2} className="text-[#7FB2FF]" />
      </span>
      <span className={`text-[17px] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>StudyCircle</span>
    </span>
  );
}

function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-[#7C2D12] px-4 py-2 text-[13px] font-medium text-white">
      <Icon name="wifiOff" size={16} />
      You're offline. You can read what's loaded, but reports can't be submitted.
    </div>
  );
}

export default function Layout() {
  const { me } = useApp();
  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-1 bg-navy px-4 py-6 md:flex">
        <Link to="/" className="mb-6 px-2">
          <Logo dark />
        </Link>
        {SIDEBAR.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${
                isActive ? 'bg-navy-700 text-white' : 'text-navy-300 hover:bg-navy-700/60 hover:text-white'
              }`
            }
          >
            <Icon name={item.icon} size={18} />
            {item.label}
          </NavLink>
        ))}
        {me && (
          <div className="mt-auto rounded-2xl bg-navy-700 p-4">
            <p className="text-xs text-navy-300">Your streak</p>
            <p className="text-xl font-extrabold text-white">
              {me.stats.currentStreak} {me.stats.currentStreak === 1 ? 'day' : 'days'}
            </p>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        {/* Mobile top bar */}
        <header className="flex items-center justify-between px-5 pb-1 pt-4 md:hidden">
          <Link to="/" aria-label="StudyCircle home">
            <Logo />
          </Link>
          {me && (
            <Link to="/profile" aria-label="Your profile">
              <Avatar name={me.name} me size={36} />
            </Link>
          )}
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-28 pt-3 md:px-10 md:pb-12 md:pt-8">
          <InstallPrompt />
          <Outlet />
        </main>

        {/* Mobile bottom navigation */}
        <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 px-2 pt-2 backdrop-blur md:hidden">
          <ul className="mx-auto flex max-w-md items-end justify-around">
            {NAV.map((item) =>
              item.primary ? (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    aria-label={item.label}
                    className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-done text-white shadow-[0_6px_16px_rgba(22,163,74,.35)]"
                  >
                    <Icon name="plus" size={26} strokeWidth={2.6} />
                  </NavLink>
                </li>
              ) : (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex min-h-[48px] w-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                        isActive ? 'text-brand' : 'text-ink-faint'
                      }`
                    }
                  >
                    <Icon name={item.icon} size={22} />
                    {item.label}
                  </NavLink>
                </li>
              )
            )}
          </ul>
        </nav>
      </div>
    </div>
  );
}

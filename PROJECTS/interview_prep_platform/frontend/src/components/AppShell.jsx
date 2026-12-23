import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const NAV = [
  { to: '/home', label: 'Home', icon: 'home' },
  { to: '/setup', label: 'Practice', icon: 'target' },
  { to: '/interview', label: 'AI Interview', icon: 'chat' },
  { to: '/learn', label: 'Learn', icon: 'book' },
  { to: '/history', label: 'History', icon: 'clock' }
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      {/* Sidebar (desktop) */}
      <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-line bg-surface/80 p-5 backdrop-blur md:flex">
        <Logo to="/home" />
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-soft hover:text-ink'
                }`
              }
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-soft/60 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-extrabold text-on-brand">
            {(user?.name || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{user?.name}</p>
            <button onClick={handleLogout} className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-bad">
              <Icon name="logout" size={12} /> Log out
            </button>
          </div>
          <ThemeToggle />
        </div>
      </aside>

      {/* Top bar (mobile) */}
      <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface/85 px-4 py-3 backdrop-blur md:hidden">
        <Logo to="/home" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={handleLogout} className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-muted" title="Log out">
            <Icon name="logout" size={17} />
          </button>
        </div>
      </header>

      <main className="md:pl-64">
        <div className="mx-auto max-w-5xl px-5 pb-28 pt-7 md:pb-12 md:pt-10">
          <Outlet />
        </div>
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface/90 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur md:hidden">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold ${
                isActive ? 'text-brand' : 'text-muted'
              }`
            }
          >
            <Icon name={item.icon} size={20} />
            {item.label.replace('AI ', '')}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

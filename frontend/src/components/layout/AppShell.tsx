import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Check,
  Info,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { useTheme } from '../../context/ThemeContext';
import type { RoleId } from '../../types/sacchasathi';
import { NeuButton } from '../ui/NeuButton';
import { NeuToggle } from '../ui/NeuToggle';
import { NAV_BY_ROLE, SidebarNav } from './SidebarNav';

const ROLE_TARGETS: { id: RoleId; label: string; to: string }[] = [
  { id: 'student', label: 'Student', to: '/student/skills' },
  { id: 'tpo', label: 'T&P Officer', to: '/tpo/cohort' },
  { id: 'recruiter', label: 'Recruiter', to: '/recruiter/search' },
  { id: 'dpdp', label: 'DPDP <18 Gate', to: '/onboarding' },
];

export function AppShell() {
  const { theme, toggleTheme } = useTheme();
  const {
    session,
    setRole,
    tenantName,
    tenantCode,
    student,
    resetDemo,
    notices,
    dismissNotice,
  } = useAppState();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const navItems = NAV_BY_ROLE[session.role];
  const current = navItems.find((item) => item.to === location.pathname) ?? navItems[0];

  const roleSwitcher = (
    <div
      className="flex items-center gap-1 rounded-2xl p-1"
      style={{
        backgroundColor: 'var(--surface-alt)',
        boxShadow:
          'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)',
      }}
      role="group"
      aria-label="Quick demo switcher"
    >
      {ROLE_TARGETS.map((role) => (
        <button
          key={role.id}
          type="button"
          onClick={() => {
            setRole(role.id);
            navigate(role.to);
          }}
          className="whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[10.5px] font-semibold transition-colors"
          style={
            session.role === role.id
              ? { backgroundColor: '#4F46E5', color: '#FFFFFF', boxShadow: '2px 2px 5px var(--shadow-dark)' }
              : { color: 'var(--ink-soft)' }
          }
        >
          {role.label}
        </button>
      ))}
    </div>
  );

  const sidebarBody = (
    <div className="flex h-full flex-col gap-5">
      <div className="flex items-center gap-3 px-1">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-2xl"
          style={{ backgroundColor: '#4F46E5', boxShadow: '4px 4px 10px var(--shadow-dark), -4px -4px 10px var(--shadow-light)' }}
        >
          <svg width="24" height="24" viewBox="0 0 64 64" aria-hidden="true">
            <path d="M16 18h32v7H24v8h18v7H24v9h24v7H16z" fill="#ECEAF6" />
            <circle cx="48" cy="46" r="7" fill="#10B981" />
            <path d="M45 46.2l2 2.1 3.6-3.9" stroke="#ECEAF6" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="text-[15px] font-bold leading-tight tracking-tight text-ink">SacchaSathi</p>
          <p className="truncate text-[10px] leading-tight text-ink-soft">Evidence-gated placement</p>
        </div>
      </div>

      <div className="neu-in-sm px-3 py-2.5" style={{ borderRadius: 14 }}>
        <p className="label-caps">Active tenant</p>
        <p className="mt-1 truncate text-[11.5px] font-semibold text-ink" title={tenantName}>
          {tenantName}
        </p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="tabular text-[10px] text-ink-soft">{tenantCode}</span>
          <span className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide" style={{ backgroundColor: '#10B981', color: '#FFFFFF' }}>
            Isolated
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        <p className="label-caps mb-2 px-2">
          {session.role === 'tpo'
            ? 'Officer workspace'
            : session.role === 'recruiter'
              ? 'Recruiter workspace'
              : session.role === 'dpdp'
                ? 'Consent'
                : 'Student workspace'}
        </p>
        <SidebarNav role={session.role} />
      </div>

      <div className="neu-out px-3 py-3" style={{ borderRadius: 16 }}>
        <NeuToggle
          checked={theme === 'dark'}
          onChange={toggleTheme}
          label="Dark mode"
          size="sm"
          showStateText
        />
        <button
          type="button"
          onClick={resetDemo}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[10.5px] font-semibold text-ink-soft transition-colors"
          style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 2px 2px 5px var(--shadow-dark), inset -2px -2px 5px var(--shadow-light)' }}
        >
          <RotateCcw size={12} /> Reset demo data
        </button>
        <p className="mt-2.5 text-center text-[9px] leading-snug text-ink-soft">
          Offline prototype · no network calls
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="mx-auto flex w-full max-w-[1560px]">
        <aside className="sticky top-0 hidden h-screen w-[276px] shrink-0 flex-col px-4 py-5 lg:flex print-hide">
          {sidebarBody}
        </aside>

        <div className="min-w-0 flex-1">
          <header
            className="sticky top-0 z-30 px-4 pb-3 pt-4 sm:px-6 print-hide"
            style={{ backgroundColor: 'var(--surface)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  className="neu-btn flex h-10 w-10 items-center justify-center lg:hidden"
                  aria-label="Open navigation"
                  onClick={() => setMobileOpen(true)}
                >
                  <Menu size={18} />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-ink-soft">
                    <span className="hidden sm:inline">{tenantCode}</span>
                    <span className="hidden sm:inline opacity-50">/</span>
                    <span>{session.deptId}</span>
                  </div>
                  <h2 className="truncate text-[15px] font-bold leading-tight text-ink">
                    {current?.label ?? 'SacchaSathi'}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="hidden md:block">{roleSwitcher}</div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                    className="neu-btn flex h-9 w-9 items-center justify-center"
                  >
                    {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                  </button>
                  <button
                    type="button"
                    className="neu-btn relative flex h-9 w-9 items-center justify-center"
                    aria-label="Notifications"
                    onClick={() => navigate('/student/privacy')}
                  >
                    <Bell size={15} />
                    <span
                      className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: '#EF4444' }}
                    />
                  </button>
                  <div
                    className="flex items-center gap-2 rounded-2xl px-2 py-1.5"
                    style={{ backgroundColor: 'var(--surface)', boxShadow: 'var(--out-sm)' }}
                  >
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: '#4F46E5' }}
                    >
                      {student.initials}
                    </span>
                    <span className="hidden text-left sm:block">
                      <span className="block text-[10.5px] font-bold leading-tight text-ink">
                        {student.name.split(' ')[0]}
                      </span>
                      <span className="block text-[9px] leading-tight text-ink-soft">{student.rollNo}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-2 md:hidden">{roleSwitcher}</div>
          </header>

          <main className="px-4 pb-16 pt-2 sm:px-6 lg:px-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ backgroundColor: 'rgba(30, 27, 58, 0.35)' }}
          >
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="h-full w-[286px] overflow-y-auto p-4"
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="neu-btn flex h-9 w-9 items-center justify-center"
                  aria-label="Close navigation"
                >
                  <X size={16} />
                </button>
              </div>
              {sidebarBody}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(340px,calc(100vw-2rem))] flex-col gap-2">
        <AnimatePresence>
          {notices.map((notice) => {
            const color =
              notice.tone === 'success'
                ? '#10B981'
                : notice.tone === 'error'
                  ? '#EF4444'
                  : notice.tone === 'warn'
                    ? '#F59E0B'
                    : '#3B82F6';
            const Icon = notice.tone === 'success' ? Check : notice.tone === 'warn' || notice.tone === 'error' ? TriangleAlert : Info;
            return (
              <motion.div
                key={notice.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                className="pointer-events-auto flex items-start gap-2.5 rounded-2xl px-3.5 py-3"
                style={{ backgroundColor: 'var(--surface)', boxShadow: 'var(--out)' }}
                role="status"
              >
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: color }}
                >
                  <Icon size={13} />
                </span>
                <p className="flex-1 text-[11.5px] leading-snug text-ink">{notice.text}</p>
                <button
                  type="button"
                  onClick={() => dismissNotice(notice.id)}
                  aria-label="Dismiss notification"
                  className="text-ink-soft"
                >
                  <X size={13} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <div className="fixed bottom-4 left-4 z-40 md:hidden">
        <NeuButton size="xs" icon={theme === 'dark' ? Sun : Moon} onClick={toggleTheme}>
          {theme === 'dark' ? 'Light' : 'Dark'}
        </NeuButton>
      </div>
    </div>
  );
}

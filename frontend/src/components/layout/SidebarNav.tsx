import { motion } from 'framer-motion';
import {
  BarChart3,
  CalendarDays,
  Compass,
  Columns3,
  FileSpreadsheet,
  Fingerprint,
  GitBranch,
  Scale,
  ScrollText,
  Search,
  ShieldCheck,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { RoleId } from '../../types/sacchasathi';

interface NavItem {
  to: string;
  label: string;
  hint: string;
  icon: LucideIcon;
}

export const NAV_BY_ROLE: Record<RoleId, NavItem[]> = {
  student: [
    { to: '/student/skills', label: 'Skill Graph Profile', hint: 'SHC · resume', icon: Fingerprint },
    { to: '/student/evidence', label: 'Evidence & Viva', hint: 'GitHub · AST · live viva', icon: GitBranch },
    { to: '/student/drive', label: 'Mock Drive Arena', hint: '3 rounds · report', icon: Target },
    { to: '/student/learning', label: 'Learning Path', hint: 'Proof tasks', icon: Compass },
    { to: '/student/privacy', label: 'Drives & Privacy', hint: 'DPDP controls', icon: ShieldCheck },
  ],
  tpo: [
    { to: '/tpo/cohort', label: 'Cohort Analytics', hint: 'Heatmap · forecast', icon: BarChart3 },
    { to: '/tpo/audit', label: 'Approvals & Ledger', hint: 'Human-in-the-loop', icon: ScrollText },
    { to: '/tpo/fairness', label: 'Fairness Simulator', hint: '4/5ths rule', icon: Scale },
    { to: '/tpo/orchestrator', label: 'Drive Orchestrator', hint: 'Calendar · mailer', icon: CalendarDays },
    { to: '/tpo/naac', label: 'NAAC / NIRF Export', hint: 'Criterion 5.2.1', icon: FileSpreadsheet },
  ],
  recruiter: [
    { to: '/recruiter/search', label: 'Verified Talent', hint: 'Reason codes', icon: Search },
    { to: '/recruiter/pipeline', label: 'Shortlist & Offers', hint: 'VC inspector', icon: Columns3 },
  ],
  dpdp: [
    { to: '/onboarding', label: 'Consent Wizard', hint: 'DPDP Rules 2025', icon: ShieldCheck },
  ],
};

export function SidebarNav({ role }: { role: RoleId }) {
  const location = useLocation();
  const navigate = useNavigate();
  const items = NAV_BY_ROLE[role];

  return (
    <nav className="flex flex-col gap-2" aria-label="Primary">
      {items.map((item) => {
        const active = location.pathname === item.to;
        const Icon = item.icon;
        return (
          <button
            key={item.to}
            type="button"
            onClick={() => navigate(item.to)}
            aria-current={active ? 'page' : undefined}
            className="group relative flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors"
          >
            {active ? (
              <motion.span
                layoutId="activeNavPill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-2xl"
                style={{
                  backgroundColor: 'var(--surface-alt)',
                  boxShadow:
                    'inset 5px 5px 10px var(--shadow-dark), inset -5px -5px 10px var(--shadow-light)',
                }}
              />
            ) : null}
            <span
              className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: active ? '#4F46E5' : 'var(--surface)',
                color: active ? '#FFFFFF' : 'var(--ink-soft)',
                boxShadow: active
                  ? '3px 3px 7px var(--shadow-dark), -3px -3px 7px var(--shadow-light)'
                  : 'var(--out-sm)',
              }}
            >
              <Icon size={17} strokeWidth={2.1} />
            </span>
            <span className="relative z-10 min-w-0">
              <span
                className="block truncate text-[12.5px] font-semibold leading-tight"
                style={{ color: active ? 'var(--ink)' : 'var(--ink-soft)' }}
              >
                {item.label}
              </span>
              <span className="mt-0.5 block truncate text-[10px] leading-tight text-ink-soft opacity-80">
                {item.hint}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}

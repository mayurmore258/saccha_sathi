import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Check,
  GraduationCap,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TENANTS } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { useTheme } from '../../context/ThemeContext';
import type { RoleId } from '../../types/sacchasathi';
import { NeuButton } from '../../components/ui/NeuButton';
import { NeuCard } from '../../components/ui/NeuCard';

const ROLES: { id: RoleId; label: string; desc: string; icon: typeof GraduationCap }[] = [
  { id: 'student', label: 'Student', desc: 'Skill graph, viva, mock drives', icon: GraduationCap },
  { id: 'tpo', label: 'T&P Officer', desc: 'Cohort analytics, ledger, fairness', icon: Users },
  { id: 'recruiter', label: 'Recruiter', desc: 'Verified search, VC inspector', icon: Building2 },
  { id: 'dpdp', label: 'DPDP <18 Gate', desc: 'Consent wizard + parental token', icon: ShieldCheck },
];

const ROLE_ROUTE: Record<RoleId, string> = {
  student: '/student/skills',
  tpo: '/tpo/cohort',
  recruiter: '/recruiter/search',
  dpdp: '/onboarding',
};

export default function TenantLoginPage() {
  const navigate = useNavigate();
  const { signIn } = useAppState();
  const { theme, toggleTheme } = useTheme();

  const [tenantId, setTenantId] = useState('dj');
  const [deptId, setDeptId] = useState('AI & Data Science');
  const [role, setRole] = useState<RoleId>('student');
  const [notice, setNotice] = useState('');

  const tenant = useMemo(() => TENANTS.find((t) => t.id === tenantId) ?? TENANTS[0], [tenantId]);

  const handleTenantChange = (nextId: string) => {
    const next = TENANTS.find((t) => t.id === nextId);
    setTenantId(nextId);
    setDeptId(next?.depts[0] ?? deptId);
    setNotice(
      next?.isolated
        ? 'Cross-tenant isolation: VPPCOE & VA records stay invisible to DJSCE roles until an explicit data-sharing grant is signed.'
        : '',
    );
  };

  const start = (nextRole: RoleId = role) => {
    signIn({ tenantId, deptId, role: nextRole });
    navigate(ROLE_ROUTE[nextRole]);
  };

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ backgroundColor: 'var(--surface)' }}>
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-[420px] w-[420px] rounded-full"
        style={{ backgroundColor: '#4F46E5', opacity: 0.06 }}
      />
      <div
        className="pointer-events-none absolute -bottom-52 -left-32 h-[460px] w-[460px] rounded-full"
        style={{ backgroundColor: '#10B981', opacity: 0.07 }}
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1200px] flex-col px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: '#4F46E5',
                boxShadow: '4px 4px 10px var(--shadow-dark), -4px -4px 10px var(--shadow-light)',
              }}
            >
              <svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true">
                <path d="M16 18h32v7H24v8h18v7H24v9h24v7H16z" fill="#ECEAF6" />
                <circle cx="48" cy="46" r="7" fill="#10B981" />
                <path d="M45 46.2l2 2.1 3.6-3.9" stroke="#ECEAF6" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <p className="text-[15px] font-bold leading-tight text-ink">SacchaSathi</p>
              <p className="text-[10px] leading-tight text-ink-soft">Evidence-gated placement intelligence</p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="neu-btn flex h-9 w-9 items-center justify-center"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        <div className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div
              className="mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5"
              style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)' }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: '#10B981' }} />
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-ink-soft">
                DPDP Rules 2025 ready · W3C VC 2.0
              </span>
            </div>
            <h1 className="max-w-xl text-[34px] font-bold leading-[1.08] tracking-tight text-ink sm:text-[44px]">
              Proof, not promises.
              <span className="block" style={{ color: '#4F46E5' }}>
                Placement intelligence on evidence.
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-ink-soft">
              Every skill on a SacchaSathi profile is gated by authored code, machine tests, a
              2-minute mutation viva and decay-aware confidence — then signed as a Verifiable
              Credential your recruiters can check in one click.
            </p>

            <div className="mt-6 grid max-w-lg grid-cols-3 gap-3">
              {[
                { label: 'SHC gate', value: '≥ 70%', note: 'W3C VC issued' },
                { label: 'AI-detector penalty', value: '0%', note: 'Pan et al. 2024' },
                { label: 'Shortlist time', value: '< 1 min', note: 'vs ~3 days' },
              ].map((stat) => (
                <div key={stat.label} className="neu-out px-3 py-3" style={{ borderRadius: 16 }}>
                  <p className="text-[9px] font-bold uppercase leading-tight tracking-wider text-ink-soft">
                    {stat.label}
                  </p>
                  <p className="tabular mt-1.5 text-[17px] font-bold leading-none text-ink">{stat.value}</p>
                  <p className="mt-1 text-[9.5px] leading-tight text-ink-soft">{stat.note}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => start(r.id)}
                  className="neu-btn flex items-center gap-1.5 px-3 py-2 text-[10.5px] font-semibold"
                >
                  <r.icon size={12} />
                  1-click {r.label}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[10px] text-ink-soft">
              No password needed in this offline prototype — every role is a self-contained demo.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="neu-out p-5 sm:p-7" style={{ borderRadius: 26 }}>
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p className="label-caps">Screen 1 · Multi-tenant login</p>
                  <h2 className="mt-1.5 text-lg font-bold text-ink">Pick your workspace</h2>
                </div>
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 2px 2px 5px var(--shadow-dark), inset -2px -2px 5px var(--shadow-light)' }}
                >
                  <ShieldCheck size={16} style={{ color: '#4F46E5' }} />
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="label-caps" htmlFor="university">
                    University
                  </label>
                  <div className="neu-in-sm mt-1.5 px-3 py-2.5" style={{ borderRadius: 12 }}>
                    <p className="text-[12.5px] font-semibold text-ink">University of Mumbai</p>
                  </div>
                </div>

                <div>
                  <label className="label-caps" htmlFor="college">
                    College / tenant
                  </label>
                  <select
                    id="college"
                    value={tenantId}
                    onChange={(event) => handleTenantChange(event.target.value)}
                    className="neu-in-sm mt-1.5 w-full px-3 py-2.5 text-[12.5px] font-semibold text-ink outline-none"
                    style={{ borderRadius: 12, backgroundColor: 'var(--surface-alt)' }}
                  >
                    {TENANTS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.college}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[10px] text-ink-soft">
                    Tenant code {tenant.code} · {tenant.students} students · {tenant.placementRate}% placed
                  </p>
                </div>

                <div>
                  <label className="label-caps" htmlFor="department">
                    Department
                  </label>
                  <select
                    id="department"
                    value={deptId}
                    onChange={(event) => setDeptId(event.target.value)}
                    className="neu-in-sm mt-1.5 w-full px-3 py-2.5 text-[12.5px] font-semibold text-ink outline-none"
                    style={{ borderRadius: 12, backgroundColor: 'var(--surface-alt)' }}
                  >
                    {tenant.depts.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="label-caps mb-1.5">Role</p>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map((r) => {
                      const active = role === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRole(r.id)}
                          className="rounded-xl px-3 py-2.5 text-left transition-all"
                          style={{
                            backgroundColor: active ? '#4F46E5' : 'var(--surface)',
                            color: active ? '#FFFFFF' : 'var(--ink)',
                            boxShadow: active
                              ? 'inset 3px 3px 7px #3730a3, inset -3px -3px 7px #6a63f0'
                              : 'var(--out-sm)',
                          }}
                          aria-pressed={active}
                        >
                          <span className="flex items-center gap-1.5 text-[11.5px] font-bold">
                            <r.icon size={13} /> {r.label}
                          </span>
                          <span
                            className="mt-0.5 block text-[9.5px] leading-tight"
                            style={{ color: active ? 'rgba(255,255,255,0.82)' : 'var(--ink-soft)' }}
                          >
                            {r.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {notice ? (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-2 rounded-xl px-3 py-2.5"
                    style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 2px 2px 6px var(--shadow-dark), inset -2px -2px 6px var(--shadow-light)' }}
                  >
                    <ShieldCheck size={14} className="mt-0.5 shrink-0" style={{ color: '#F59E0B' }} />
                    <p className="text-[10.5px] leading-snug text-ink-soft">{notice}</p>
                  </motion.div>
                ) : null}

                <NeuButton variant="primary" size="lg" full iconRight={ArrowRight} onClick={() => start()}>
                  Continue as {ROLES.find((r) => r.id === role)?.label}
                </NeuButton>

                <div className="flex items-center justify-center gap-1.5 text-[9.5px] text-ink-soft">
                  <Check size={11} style={{ color: '#10B981' }} />
                  Consent notice shown before any skill data is processed
                </div>
              </div>
            </div>

            <NeuCard inset className="mt-4" padded={false}>
              <div className="px-4 py-3">
                <p className="text-[10.5px] leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">DEMO NOTE ·</span> Two isolated tenants are
                  seeded. DJSCE holds 14 verified students and 6 signed ledger blocks; searching
                  VPPCOE &amp; VA as a DJSCE recruiter returns 0 records by design.
                </p>
              </div>
            </NeuCard>
          </motion.div>
        </div>

        <p className="pb-2 text-center text-[9.5px] text-ink-soft">
          SacchaSathi · standalone frontend prototype · all data is synthetic and hardcoded
        </p>
      </div>
    </div>
  );
}

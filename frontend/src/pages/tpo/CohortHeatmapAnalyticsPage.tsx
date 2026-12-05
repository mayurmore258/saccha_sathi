import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BellRing,
  CalendarClock,
  Download,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AT_RISK_FORECAST,
  BRANCH_HEATMAP,
  COHORT_STATE_CHART,
  HEATMAP_SKILLS,
  JD_GAP_ALERTS,
  KPI_CARDS,
  RESEARCH_REFS,
  WORKSHOP_CHART_DATA,
  WORKSHOP_IMPACT,
} from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { MiniBar, NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';

const TONE: Record<string, string> = {
  brand: '#4F46E5',
  verified: '#10B981',
  evidence: '#3B82F6',
  observed: '#F59E0B',
};

const heatColor = (value: number) => {
  if (value <= 30) return '#10B981';
  if (value <= 50) return '#3B82F6';
  if (value <= 70) return '#F59E0B';
  return '#EF4444';
};

export default function CohortHeatmapAnalyticsPage() {
  const { notify } = useAppState();
  const [selected, setSelected] = useState<{ branch: string; skill: string; value: number }>({
    branch: BRANCH_HEATMAP[0].branch,
    skill: HEATMAP_SKILLS[2],
    value: BRANCH_HEATMAP[0].values[HEATMAP_SKILLS[2]],
  });

  const totalCohort = BRANCH_HEATMAP.reduce((sum, row) => sum + row.cohort, 0);

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 8 · T&P officer"
        title="Cohort intelligence"
        description="Where the batch is weak, which live JDs it blocks, and what a four-week workshop actually changed. Every figure is computed from the verified skill graph, not a Google Form."
        actions={
          <>
            <Pill tone="verified">{totalCohort} students · 5 branches</Pill>
            <NeuButton size="sm" icon={Download} onClick={() => notify('Cohort report exported as CSV (demo).', 'success')}>
              Export report
            </NeuButton>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {KPI_CARDS.map((kpi) => (
          <NeuCard key={kpi.id} className="!p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="label-caps">{kpi.label}</p>
              <span
                className="rounded-full px-1.5 py-0.5 text-[8.5px] font-bold"
                style={{ backgroundColor: TONE[kpi.tone], color: '#FFFFFF' }}
              >
                {kpi.delta}
              </span>
            </div>
            <p className="tabular mt-1.5 text-[26px] font-bold leading-none" style={{ color: TONE[kpi.tone] }}>
              {kpi.value}
            </p>
            <p className="mt-1 text-[10px] text-ink-soft">{kpi.baseline}</p>
            <p className="mt-1.5 text-[9.5px] leading-snug text-ink-soft">{kpi.note}</p>
          </NeuCard>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">Branch × skill heatmap</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">% of students weak in each skill</h3>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { label: '≤30', color: '#10B981' },
                { label: '31–50', color: '#3B82F6' },
                { label: '51–70', color: '#F59E0B' },
                { label: '>70', color: '#EF4444' },
              ].map((step) => (
                <span key={step.label} className="flex items-center gap-1 text-[8.5px] text-ink-soft">
                  <span className="h-2.5 w-2.5 rounded" style={{ backgroundColor: step.color }} />
                  {step.label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] border-separate" style={{ borderSpacing: 4 }}>
              <thead>
                <tr>
                  <th className="text-left text-[9px] font-bold uppercase tracking-wide text-ink-soft">
                    Branch
                  </th>
                  {HEATMAP_SKILLS.map((skill) => (
                    <th key={skill} className="text-center text-[9px] font-bold uppercase tracking-wide text-ink-soft">
                      {skill}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {BRANCH_HEATMAP.map((row) => (
                  <tr key={row.branch}>
                    <td className="pr-2">
                      <p className="text-[10.5px] font-bold text-ink">{row.branch}</p>
                      <p className="text-[8.5px] text-ink-soft">n = {row.cohort}</p>
                    </td>
                    {HEATMAP_SKILLS.map((skill) => {
                      const value = row.values[skill];
                      const active = selected.branch === row.branch && selected.skill === skill;
                      return (
                        <td key={skill}>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setSelected({ branch: row.branch, skill, value })}
                            className="tabular flex h-11 w-full min-w-[54px] items-center justify-center rounded-lg text-[10.5px] font-bold text-white"
                            style={{
                              backgroundColor: heatColor(value),
                              outline: active ? '2px solid var(--ink)' : 'none',
                              outlineOffset: 2,
                            }}
                            aria-label={`${row.branch} ${skill} ${value}% weak`}
                          >
                            {value}%
                          </motion.button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold text-ink">
                  {selected.branch} · {selected.skill} · {selected.value}% weak
                </p>
                <p className="text-[9.5px] text-ink-soft">
                  ≈{' '}
                  {Math.round(
                    (selected.value / 100) *
                      (BRANCH_HEATMAP.find((row) => row.branch === selected.branch)?.cohort ?? 0),
                  )}{' '}
                  students affected · top JD gap signal for this branch
                </p>
              </div>
              <NeuButton
                size="xs"
                icon={BellRing}
                onClick={() => notify(`Workshop nudge sent to ${selected.branch} for ${selected.skill}.`, 'success')}
              >
                Nudge cohort
              </NeuButton>
            </div>
          </div>
        </NeuCard>

        <div className="space-y-4">
          <NeuCard>
            <div className="flex items-center justify-between">
              <p className="label-caps">Live JD gap alerts</p>
              <Pill tone="danger">{JD_GAP_ALERTS.length} open</Pill>
            </div>
            <div className="mt-2 space-y-2">
              {JD_GAP_ALERTS.map((alert) => {
                const color =
                  alert.severity === 'High' ? '#EF4444' : alert.severity === 'Medium' ? '#F59E0B' : '#3B82F6';
                return (
                  <div key={alert.id} className="rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10.5px] font-bold text-ink">{alert.company}</p>
                      <span className="rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase text-white" style={{ backgroundColor: color }}>
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-[9px] text-ink-soft">
                      {alert.role} · needs {alert.skills.join(' + ')}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1">
                        <MiniBar value={alert.affectedPct} color={color} height={6} />
                      </div>
                      <span className="tabular text-[9px] font-bold" style={{ color }}>
                        {alert.affectedPct}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-[8.5px] text-ink-soft">
                      {alert.applicants} applicants · closes in {alert.closes}
                    </p>
                  </div>
                );
              })}
            </div>
          </NeuCard>

          <NeuCard inset>
            <div className="flex items-center gap-2">
              <Users size={13} style={{ color: '#4F46E5' }} />
              <p className="text-[10.5px] font-bold text-ink">Cohort skill states · n = 200</p>
            </div>
            <div className="mt-2 h-[130px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={COHORT_STATE_CHART} margin={{ top: 4, right: 4, bottom: 0, left: -30 }}>
                  <CartesianGrid stroke="var(--shadow-dark)" strokeDasharray="3 4" vertical={false} />
                  <XAxis dataKey="state" tick={{ fill: 'var(--ink-soft)', fontSize: 7 }} tickLine={false} axisLine={false} interval={0} />
                  <YAxis tick={{ fill: 'var(--ink-soft)', fontSize: 8 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--shadow-dark)', borderRadius: 10, fontSize: 10 }} cursor={{ fill: 'var(--surface-alt)' }} />
                  <Bar dataKey="students" radius={[5, 5, 0, 0]} fill="#4F46E5" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[9px] leading-snug text-ink-soft">
              38% of claims are still unsupported. The 17% verified is where recruiter search
              actually looks.
            </p>
          </NeuCard>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">Before vs after workshop</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">Four weeks, measurable closure</h3>
            </div>
            <Pill tone="verified">measured, not self-reported</Pill>
          </div>
          <div className="mt-3 h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WORKSHOP_CHART_DATA} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
                <CartesianGrid stroke="var(--shadow-dark)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="skill" tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--shadow-dark)', borderRadius: 12, fontSize: 11 }} cursor={{ fill: 'var(--surface-alt)' }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="Before workshop" fill="#8E8AA8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="After workshop" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[440px] text-left">
              <thead>
                <tr className="text-[8.5px] uppercase tracking-wider text-ink-soft">
                  <th className="py-1.5 font-bold">Skill</th>
                  <th className="py-1.5 font-bold">Before</th>
                  <th className="py-1.5 font-bold">After</th>
                  <th className="py-1.5 font-bold">Δ</th>
                  <th className="py-1.5 text-right font-bold">Relative drop</th>
                </tr>
              </thead>
              <tbody>
                {WORKSHOP_IMPACT.map((row) => (
                  <tr key={row.skill} className="border-t text-[10.5px]" style={{ borderColor: 'var(--shadow-dark)' }}>
                    <td className="py-1.5 font-semibold text-ink">{row.skill}</td>
                    <td className="tabular py-1.5 text-ink-soft">{row.before}%</td>
                    <td className="tabular py-1.5 font-semibold" style={{ color: '#10B981' }}>
                      {row.after}%
                    </td>
                    <td className="tabular py-1.5">
                      <span className="flex items-center gap-0.5 font-bold" style={{ color: '#10B981' }}>
                        <TrendingDown size={10} /> {row.deltaPp} pp
                      </span>
                    </td>
                    <td className="tabular py-1.5 text-right font-bold text-ink">{row.dropPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </NeuCard>

        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">6-month forecast</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">At-risk placement cohort</h3>
            </div>
            <Pill tone="observed">±7 students</Pill>
          </div>
          <div className="mt-3 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={AT_RISK_FORECAST} margin={{ top: 8, right: 8, bottom: 0, left: -26 }}>
                <CartesianGrid stroke="var(--shadow-dark)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--shadow-dark)', borderRadius: 12, fontSize: 11 }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line type="monotone" dataKey="atRisk" name="At risk (no intervention)" stroke="#EF4444" strokeWidth={2.5} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="mitigated" name="With proof tasks" stroke="#10B981" strokeWidth={2.5} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] text-ink-soft">
              <CalendarClock size={11} style={{ color: '#F59E0B' }} />
              88 students at risk by June without intervention; 61 with the proof-task queue.
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-ink-soft">
              <TrendingUp size={11} style={{ color: '#10B981' }} />
              Workshop closure rate implies 27 placements preserved.
            </div>
          </div>
          <div className="mt-2.5 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <p className="text-[9px] leading-relaxed text-ink-soft">
              <span className="font-bold text-ink">Model:</span> logistic hazard on live/dead KT,
              verified coverage and SHC decay —{' '}
              {RESEARCH_REFS.find((ref) => ref.id === 'settles')?.title}.
            </p>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <NeuButton size="xs" icon={ArrowUpRight} onClick={() => notify('At-risk list sent to 6 mentors.', 'success')}>
              Assign mentors
            </NeuButton>
            <NeuButton size="xs" icon={Download} onClick={() => notify('Forecast CSV queued for download.', 'info')}>
              CSV
            </NeuButton>
          </div>
        </NeuCard>
      </div>

      <NeuCard inset>
        <p className="label-caps mb-1.5">Analytics provenance</p>
        <p className="text-[10px] leading-relaxed text-ink-soft">
          Aggregate only — no individual is identifiable in this view, and minors are excluded from
          behavioural analytics under Rule 10. Heatmap denominators are the branch cohorts
          (n = {totalCohort}); the 200-student state sample is the T&P audit sample used in the
          research appendix.
        </p>
      </NeuCard>
    </motion.div>
  );
}

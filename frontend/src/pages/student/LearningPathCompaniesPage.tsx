import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Target,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MINI_TASKS, STATE_META, TARGET_COMPANIES } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { MiniBar, NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { ShcRadialGauge } from '../../components/ui/ShcRadialGauge';
import { SkillStateBadge } from '../../components/ui/SkillStateBadge';

export default function LearningPathCompaniesPage() {
  const { skills, completeTask, notify } = useAppState();
  const navigate = useNavigate();
  const [companyFilter, setCompanyFilter] = useState('all');

  const tasksWithState = MINI_TASKS.map((task) => {
    const skill = skills.find((s) => s.name === task.skill);
    const done = !!skill?.evidence.some((item) => item.id === `task-${task.id}`);
    return { task, skill, done };
  });

  const completedCount = tasksWithState.filter((row) => row.done).length;
  const totalMinutes = MINI_TASKS.reduce((sum, task) => sum + task.minutes, 0);

  const companies = useMemo(
    () => TARGET_COMPANIES.filter((company) => companyFilter === 'all' || company.id === companyFilter),
    [companyFilter],
  );

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 6 · Student"
        title="Target companies & proof-generating tasks"
        description="Fit scores are computed from verified SHC against each JD’s must-have skills. Every mini-task ends in an artefact the agent can verify — no self-reporting, no certificate spam."
        actions={
          <>
            <Pill tone="brand">{completedCount}/{MINI_TASKS.length} proof tasks</Pill>
            <NeuButton size="sm" icon={Target} onClick={() => navigate('/student/drive')}>
              Retake the mock drive
            </NeuButton>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">Target companies</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">Where the graph fits — and where it doesn’t</h3>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--surface-alt)' }}>
              <button
                type="button"
                onClick={() => setCompanyFilter('all')}
                className="rounded-lg px-2 py-1 text-[9.5px] font-bold uppercase"
                style={companyFilter === 'all' ? { backgroundColor: '#4F46E5', color: '#FFFFFF' } : { color: 'var(--ink-soft)' }}
              >
                All
              </button>
              {TARGET_COMPANIES.map((company) => (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => setCompanyFilter(company.id)}
                  className="rounded-lg px-2 py-1 text-[9.5px] font-bold uppercase"
                  style={
                    companyFilter === company.id
                      ? { backgroundColor: '#4F46E5', color: '#FFFFFF' }
                      : { color: 'var(--ink-soft)' }
                  }
                >
                  {company.company.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {companies.map((company) => {
              const tierColor =
                company.tier === 'Super-Dream' ? '#EF4444' : company.tier === 'Dream' ? '#F59E0B' : '#3B82F6';
              return (
                <div key={company.id} className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-bold text-ink">{company.company}</p>
                      <p className="text-[9.5px] text-ink-soft">
                        {company.role} · {company.ctc}
                      </p>
                    </div>
                    <span className="rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide" style={{ backgroundColor: tierColor, color: '#FFFFFF' }}>
                      {company.tier}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1">
                      <MiniBar value={company.fit} color={company.fit >= 85 ? '#10B981' : company.fit >= 70 ? '#3B82F6' : '#F59E0B'} height={8} />
                    </div>
                    <span className="tabular text-[12px] font-bold text-ink">{company.fit}%</span>
                    <span className="text-[8.5px] uppercase text-ink-soft">fit</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {company.mustHave.map((skillName) => {
                      const skill = skills.find((s) => s.name === skillName);
                      const ok = (skill?.shc ?? 0) >= 60;
                      return (
                        <span
                          key={skillName}
                          className="rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold"
                          style={{
                            backgroundColor: ok ? '#10B981' : 'var(--surface)',
                            color: ok ? '#FFFFFF' : 'var(--ink-soft)',
                          }}
                        >
                          {skillName} {skill ? `${skill.shc}%` : '—'}
                        </span>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-[9px] text-ink-soft">
                      {company.hires} hires · opens {company.opens}
                    </p>
                    <p className="text-[9px] font-bold" style={{ color: '#EF4444' }}>
                      gap: {company.gapSkill}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <p className="text-[9.5px] leading-relaxed text-ink-soft">
              <span className="font-bold text-ink">Fit formula:</span> weighted verified SHC on
              must-have skills × 0.7 + branch eligibility × 0.2 + interview readiness × 0.1. Only
              the verified part moves when you complete a proof task.
            </p>
          </div>
        </NeuCard>

        <NeuCard>
          <p className="label-caps">Your gaps</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold text-ink">Weakest links first</h3>
            <Pill tone="observed">{totalMinutes} min to close all</Pill>
          </div>

          <div className="mt-3 flex items-center justify-center">
            <ShcRadialGauge
              value={Math.round(
                skills.reduce((sum, skill) => sum + skill.shc, 0) / skills.length,
              )}
              state={
                Math.round(skills.reduce((sum, skill) => sum + skill.shc, 0) / skills.length) >= 70
                  ? 'Verified'
                  : 'Evidence-linked'
              }
              size={150}
              caption="Average SHC across the six-skill graph"
            />
          </div>

          <div className="mt-3 space-y-2">
            {[...skills]
              .sort((a, b) => a.shc - b.shc)
              .slice(0, 4)
              .map((skill) => (
                <div key={skill.id} className="flex items-center gap-2">
                  <span className="w-[86px] truncate text-[10px] font-semibold text-ink">{skill.name}</span>
                  <div className="flex-1">
                    <MiniBar value={skill.shc} color={STATE_META[skill.state].color} height={7} />
                  </div>
                  <span className="tabular w-7 text-right text-[9.5px] font-bold" style={{ color: STATE_META[skill.state].color }}>
                    {skill.shc}
                  </span>
                  <SkillStateBadge state={skill.state} size="xs" withDot={false} />
                </div>
              ))}
          </div>

          <div className="mt-3 rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <div className="flex items-center gap-1.5">
              <Flame size={12} style={{ color: '#F59E0B' }} />
              <p className="text-[10px] font-bold text-ink">Fastest lift</p>
            </div>
            <p className="mt-1 text-[10px] leading-snug text-ink-soft">
              System Design is Claimed and has zero evidence — a 30-minute design write-up moves it
              straight to Evidence-linked.
            </p>
          </div>
        </NeuCard>
      </div>

      <NeuCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="label-caps">Proof-generating mini tasks</p>
            <h3 className="mt-1 text-[15px] font-bold text-ink">Finish the task, earn the evidence</h3>
            <p className="mt-0.5 max-w-2xl text-[10.5px] leading-snug text-ink-soft">
              Each task is graded by a deterministic rubric in this prototype. On completion the
              evidence is linked to your skill graph, the SHC engine recomputes and the resume
              refreshes instantly.
            </p>
          </div>
          <Pill tone="verified">{completedCount} verified by agent</Pill>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {tasksWithState.map(({ task, skill, done }) => (
            <motion.div
              key={task.id}
              whileHover={{ y: -2 }}
              className="rounded-2xl px-4 py-3.5"
              style={{ backgroundColor: 'var(--surface-alt)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wide" style={{ backgroundColor: done ? '#10B981' : '#4F46E5', color: '#FFFFFF' }}>
                      {task.kind}
                    </span>
                    <span className="text-[9px] font-semibold text-ink-soft">{task.skill}</span>
                    <span className="flex items-center gap-0.5 text-[9px] text-ink-soft">
                      <Clock size={9} /> {task.minutes} min
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] font-bold leading-tight text-ink">{task.title}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-ink-soft">{task.blurb}</p>
                </div>
                {done ? (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: '#10B981' }}>
                    <Check size={15} className="text-white" />
                  </span>
                ) : (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--surface)' }}>
                    <Zap size={14} style={{ color: '#F59E0B' }} />
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <div className="flex-1">
                  <MiniBar
                    value={skill?.shc ?? 0}
                    color={STATE_META[skill?.state ?? 'Claimed'].color}
                    height={7}
                  />
                </div>
                <span className="tabular text-[10px] font-bold text-ink">{skill?.shc ?? 0}%</span>
                {skill ? <SkillStateBadge state={skill.state} size="xs" /> : null}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[9px] text-ink-soft">
                  +{task.points} points · target {task.targetState}
                </p>
                <NeuButton
                  size="xs"
                  variant={done ? 'surface' : 'primary'}
                  icon={done ? BadgeCheck : ArrowRight}
                  onClick={() => {
                    if (done) {
                      notify('Evidence already linked — the graph is up to date.', 'info');
                      return;
                    }
                    completeTask(task.id);
                  }}
                  disabled={done}
                >
                  {done ? 'Evidence linked' : 'Start & auto-verify'}
                </NeuButton>
              </div>
            </motion.div>
          ))}
        </div>
      </NeuCard>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <NeuCard>
          <p className="label-caps">4-week plan</p>
          <h3 className="mt-1 text-[14px] font-bold text-ink">Agent-assembled roadmap</h3>
          <div className="mt-3 space-y-2.5">
            {[
              {
                week: 'Week 1',
                title: 'Docker artefact + FinEdge JD gap',
                detail: 'Multi-stage build, healthcheck, image digest. Closes the top JD gap.',
                done: tasksWithState.find((row) => row.task.id === 'task-docker')?.done ?? false,
              },
              {
                week: 'Week 2',
                title: 'System design write-up',
                detail: 'Rate limiter ADR reviewed against a 4-point rubric.',
                done: tasksWithState.find((row) => row.task.id === 'task-system')?.done ?? false,
              },
              {
                week: 'Week 3',
                title: 'React optimistic UI + viva',
                detail: 'Ship the PR, then clear the mutation viva to cross 82%.',
                done: tasksWithState.find((row) => row.task.id === 'task-react')?.done ?? false,
              },
              {
                week: 'Week 4',
                title: 'SQL recency reset',
                detail: 'Window-function test resets the 18-month half-life clock.',
                done: tasksWithState.find((row) => row.task.id === 'task-sql')?.done ?? false,
              },
            ].map((item) => (
              <div key={item.week} className="flex gap-2.5 rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold"
                  style={{
                    backgroundColor: item.done ? '#10B981' : '#4F46E5',
                    color: '#FFFFFF',
                  }}
                >
                  {item.done ? <Check size={12} /> : item.week.replace('Week ', '')}
                </span>
                <div>
                  <p className="text-[10.5px] font-bold text-ink">
                    {item.week} · {item.title}
                  </p>
                  <p className="mt-0.5 text-[9.5px] leading-snug text-ink-soft">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </NeuCard>

        <NeuCard inset>
          <div className="flex items-center gap-2">
            <Compass size={14} style={{ color: '#4F46E5' }} />
            <p className="text-[11px] font-bold text-ink">How the agent chooses tasks</p>
          </div>
          <div className="mt-2 space-y-2">
            {[
              'Rank skills by (JD demand × gap) ÷ minutes to verify.',
              'Prefer tasks that produce machine-checkable artefacts over certificates.',
              'Respect the certificate cap of 0.25 — extra MOOCs stop moving the score.',
              'Recompute SHC after every artefact and re-rank the queue.',
            ].map((line, index) => (
              <div key={line} className="flex gap-2">
                <span className="tabular mt-0.5 text-[9px] font-bold text-ink-soft">0{index + 1}</span>
                <p className="text-[10px] leading-snug text-ink-soft">{line}</p>
              </div>
            ))}
          </div>
          <NeuButton size="sm" className="mt-3" iconRight={ChevronRight} onClick={() => navigate('/student/skills')}>
            Inspect the updated graph
          </NeuButton>
          <div className="mt-3 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <p className="text-[9px] leading-snug text-ink-soft">
              Certificates alone are capped at 25%. Evidence-linked needs an artefact with
              authorship; Verified needs a viva.
            </p>
          </div>
        </NeuCard>
      </div>
    </motion.div>
  );
}

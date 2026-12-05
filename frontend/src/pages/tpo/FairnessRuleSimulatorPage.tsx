import { motion } from 'framer-motion';
import {
  Check,
  ClipboardCopy,
  GitBranch,
  History,
  Save,
  Scale,
  Sliders,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeFairness, RULE_VERSIONS } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { MiniBar, NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { NeuSlider } from '../../components/ui/NeuSlider';
import { NeuToggle } from '../../components/ui/NeuToggle';
import { SkillStateBadge } from '../../components/ui/SkillStateBadge';

export default function FairnessRuleSimulatorPage() {
  const { rules, updateRules, publishRules, notify } = useAppState();
  const [showJson, setShowJson] = useState(false);

  const report = useMemo(() => computeFairness(rules), [rules]);
  const failing = report.dimensions.filter((dimension) => !dimension.pass);

  const ruleJson = JSON.stringify(
    {
      version: rules.version,
      effectiveFrom: rules.effectiveFrom,
      publishedBy: rules.publishedBy,
      eligibility: {
        cgpaMin: rules.cgpaMin,
        liveKtMax: rules.liveKtMax,
        deadKtMax: rules.deadKtMax,
        offerLock: rules.offerLock === 1 ? 'single-offer' : 'open',
      },
      fairness: {
        test: 'four-fifths',
        threshold: 0.8,
        observedWorst: Number(report.worstRatio.toFixed(3)),
        status: report.allPass ? 'pass' : 'review',
      },
      eligibleVerifiedStudents: report.eligibleVerified,
    },
    null,
    2,
  );

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 10 · T&P officer"
        title="Versioned rule builder & 4/5ths fairness"
        description="Eligibility rules are data, not code — every version is published with a fairness audit. Slide the CGPA threshold and watch the college-tier ratio and the eligible verified pool move together."
        actions={
          <>
            <Pill tone={report.allPass ? 'verified' : 'danger'}>
              worst ratio {report.worstRatio.toFixed(2)}
            </Pill>
            <NeuButton size="sm" variant="primary" icon={Save} onClick={publishRules}>
              Publish {rules.version === 'v1.4' ? 'v1.5' : rules.version}
            </NeuButton>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
        <div className="space-y-4">
          <NeuCard>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="label-caps">Live rule builder</p>
                <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                  <Sliders size={14} /> {rules.version} parameters
                </h3>
              </div>
              <SkillStateBadge state={report.allPass ? 'Verified' : 'Expired'} size="xs" />
            </div>

            <div className="mt-3 space-y-4">
              <NeuSlider
                label="Minimum CGPA"
                value={rules.cgpaMin}
                min={6.5}
                max={9}
                step={0.1}
                onChange={(value) => updateRules({ cgpaMin: Number(value.toFixed(1)) })}
                format={(value) => value.toFixed(1)}
                tone="#4F46E5"
                hint="Default v1.4 = 7.5. Relaxing to 7.0 clears the tier review and adds 28 verified students."
                leftLabel="6.5 · inclusive"
                rightLabel="9.0 · selective"
              />
              <NeuSlider
                label="Live KT allowed"
                value={rules.liveKtMax}
                min={0}
                max={2}
                step={1}
                onChange={(value) => updateRules({ liveKtMax: value })}
                format={(value) => `${value} live`}
                tone="#3B82F6"
                hint="Live (current-semester) backlogs are the strongest negative signal for offer conversion."
                leftLabel="none"
                rightLabel="2 allowed"
              />
              <NeuSlider
                label="Dead KT allowed"
                value={rules.deadKtMax}
                min={0}
                max={3}
                step={1}
                onChange={(value) => updateRules({ deadKtMax: value })}
                format={(value) => `${value} dead`}
                tone="#F59E0B"
                hint="Dead KT = 1 is the current policy; the simulator shows who gains when relaxed."
                leftLabel="0"
                rightLabel="3"
              />
              <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <NeuToggle
                  checked={rules.offerLock === 1}
                  onChange={(value) => updateRules({ offerLock: value ? 1 : 0 })}
                  label="Single-offer lock"
                  description="A student holding one offer cannot sit for lower-tier drives."
                  size="sm"
                  tone="#EF4444"
                  showStateText
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <NeuButton
                size="sm"
                variant="primary"
                icon={Check}
                onClick={() => {
                  updateRules({ cgpaMin: 7.0 });
                  notify('Recommended patch applied: CGPA 7.0. Tier ratio should move to 0.86.', 'success');
                }}
              >
                Apply recommended fix · CGPA 7.0
              </NeuButton>
              <NeuButton
                size="sm"
                icon={GitBranch}
                onClick={() => {
                  updateRules({ cgpaMin: 7.5, liveKtMax: 0, deadKtMax: 1, offerLock: 1 });
                  notify('Rules restored to the v1.4 defaults.', 'info');
                }}
              >
                Restore v1.4
              </NeuButton>
              <NeuButton size="sm" icon={ClipboardCopy} onClick={() => setShowJson((prev) => !prev)}>
                {showJson ? 'Hide JSON' : 'View JSON'}
              </NeuButton>
            </div>
          </NeuCard>

          <NeuCard inset={!showJson}>
            <div className="flex items-center justify-between gap-2">
              <p className="label-caps">Version history</p>
              <History size={13} style={{ color: '#8E8AA8' }} />
            </div>
            <div className="mt-2 space-y-2">
              {RULE_VERSIONS.map((version) => (
                <div
                  key={version.version}
                  className="flex items-start justify-between gap-2 rounded-xl px-2.5 py-2"
                  style={{
                    backgroundColor: version.version === rules.version ? '#4F46E5' : 'var(--surface-alt)',
                    color: version.version === rules.version ? '#FFFFFF' : 'var(--ink)',
                  }}
                >
                  <div>
                    <p className="text-[10px] font-bold">
                      {version.version} · CGPA ≥ {version.cgpaMin.toFixed(1)} · KT {version.liveKtMax}/{version.deadKtMax}
                    </p>
                    <p
                      className="text-[8.5px] leading-snug"
                      style={{ color: version.version === rules.version ? 'rgba(255,255,255,0.8)' : 'var(--ink-soft)' }}
                    >
                      {version.note}
                    </p>
                  </div>
                  <span className="shrink-0 text-[8px] font-semibold opacity-80">{version.effectiveFrom}</span>
                </div>
              ))}
            </div>
          </NeuCard>
        </div>

        <div className="space-y-4">
          <NeuCard>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="label-caps">Four-fifths audit</p>
                <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                  <Scale size={14} /> ratio = min group rate ÷ max group rate
                </h3>
                <p className="mt-0.5 text-[10px] text-ink-soft">
                  Pass threshold ≥ 0.80. Below that the rule is legally exposed and must be reviewed.
                </p>
              </div>
              <span
                className="rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide"
                style={{
                  backgroundColor: report.allPass ? '#10B981' : '#EF4444',
                  color: '#FFFFFF',
                }}
              >
                {report.allPass ? 'all pass' : `${failing.length} review`}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {report.dimensions.map((dimension) => {
                const minGroup = [...dimension.groups].sort((a, b) => a.rate - b.rate)[0];
                return (
                  <motion.div
                    key={dimension.id}
                    animate={dimension.pass ? { scale: 1 } : { scale: [1, 1.004, 1] }}
                    transition={dimension.pass ? { duration: 0.2 } : { duration: 1.4, repeat: Infinity }}
                    className="rounded-2xl px-3.5 py-3"
                    style={{
                      backgroundColor: 'var(--surface-alt)',
                      borderLeft: `4px solid ${dimension.pass ? '#10B981' : '#EF4444'}`,
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold text-ink">{dimension.label}</p>
                        <p className="text-[8.5px] text-ink-soft">{dimension.note}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {!dimension.pass ? (
                          <span className="flex items-center gap-1 text-[8.5px] font-bold uppercase" style={{ color: '#EF4444' }}>
                            <span className="h-1.5 w-1.5 rounded-full flat-pulse" style={{ backgroundColor: '#EF4444' }} />
                            review
                          </span>
                        ) : null}
                        <span
                          className="tabular text-[18px] font-bold leading-none"
                          style={{ color: dimension.pass ? '#10B981' : '#EF4444' }}
                        >
                          {dimension.ratio.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="relative mt-2">
                      <MiniBar
                        value={dimension.ratio * 100}
                        color={dimension.pass ? '#10B981' : '#EF4444'}
                        height={10}
                      />
                      <span
                        className="absolute top-[-3px] h-4 w-[2px]"
                        style={{ left: '80%', backgroundColor: 'var(--ink)' }}
                        title="4/5ths threshold"
                      />
                    </div>

                    <div className="mt-2 grid gap-1 sm:grid-cols-3">
                      {dimension.groups.map((group) => (
                        <div key={group.id} className="flex items-center justify-between gap-1 rounded-lg px-1.5 py-1" style={{ backgroundColor: 'var(--surface)' }}>
                          <span className="truncate text-[8.5px] text-ink-soft">{group.label}</span>
                          <span className="tabular text-[9px] font-bold text-ink">
                            {Math.round(group.rate * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                    {!dimension.pass ? (
                      <p className="mt-1.5 text-[8.5px] font-semibold" style={{ color: '#EF4444' }}>
                        Lowest group: {minGroup.label} at {Math.round(minGroup.rate * 100)}% · {Math.round((0.8 - dimension.ratio) * 100)} pts below the line
                      </p>
                    ) : null}
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <p className="label-caps">Eligible verified pool</p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="tabular text-[20px] font-bold text-ink">{report.eligibleVerified}</span>
                  <span
                    className="tabular text-[10px] font-bold"
                    style={{ color: report.deltaEligible > 0 ? '#10B981' : 'var(--ink-soft)' }}
                  >
                    {report.deltaEligible > 0 ? `+${report.deltaEligible}` : 'baseline'}
                  </span>
                </div>
                <p className="text-[9px] text-ink-soft">from {report.baselineEligible} at v1.4 defaults</p>
              </div>
              <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <p className="label-caps">Tier-2 ratio impact</p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="tabular text-[20px] font-bold" style={{ color: '#10B981' }}>
                    {report.dimensions.find((d) => d.id === 'tier')?.ratio.toFixed(2)}
                  </span>
                  <span className="text-[9px] text-ink-soft">
                    from 0.78 at CGPA 7.5
                  </span>
                </div>
                <p className="text-[9px] text-ink-soft">+28 verified students become eligible</p>
              </div>
            </div>
          </NeuCard>

          {showJson ? (
            <NeuCard>
              <div className="flex items-center justify-between gap-2">
                <p className="label-caps">Published rule document</p>
                <NeuButton
                  size="xs"
                  icon={ClipboardCopy}
                  onClick={() => {
                    void navigator.clipboard?.writeText(ruleJson);
                    notify('Rule JSON copied.', 'info');
                  }}
                >
                  Copy
                </NeuButton>
              </div>
              <pre
                className="mt-2 max-h-[260px] overflow-auto rounded-xl p-3 font-mono text-[9.5px] leading-relaxed text-ink-soft"
                style={{ backgroundColor: 'var(--surface-alt)' }}
              >
                {ruleJson}
              </pre>
              <p className="mt-1.5 text-[9px] text-ink-soft">
                This exact document is hashed into ledger block #{rules.version} on publish.
              </p>
            </NeuCard>
          ) : (
            <NeuCard inset>
              <div className="flex items-start gap-2">
                <TriangleAlert size={13} className="mt-0.5 shrink-0" style={{ color: '#F59E0B' }} />
                <div>
                  <p className="text-[10.5px] font-bold text-ink">Tier review · what changed</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-ink-soft">
                    At CGPA ≥ 7.5 the college-tier ratio is 0.78 — below the 0.80 four-fifths line.
                    Dropping to 7.0 adds 28 verified students from affiliated and rural feeder
                    colleges, moving the ratio to 0.86 with no loss of verified quality (all 28 carry
                    at least two evidence channels).
                  </p>
                </div>
              </div>
            </NeuCard>
          )}

          <NeuCard inset>
            <div className="flex items-center gap-2">
              <Users size={13} style={{ color: '#4F46E5' }} />
              <p className="text-[10.5px] font-bold text-ink">Why this matters for NAAC</p>
            </div>
            <p className="mt-1 text-[9.5px] leading-relaxed text-ink-soft">
              Criterion 5.1.1 and NIRF GO both read the same cohort. A rule that silently excludes
              tier-2 and tier-3 colleges inflates the placement percentage while shrinking
              inclusivity — the audit makes that trade-off explicit before publication.
            </p>
          </NeuCard>
        </div>
      </div>
    </motion.div>
  );
}

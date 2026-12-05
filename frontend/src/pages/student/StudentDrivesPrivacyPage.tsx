import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import type { Drive } from '../../types/sacchasathi';
import { NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { NeuToggle } from '../../components/ui/NeuToggle';
import { SkillStateBadge } from '../../components/ui/SkillStateBadge';

const TIER_COLOR: Record<Drive['tier'], string> = {
  'Super-Dream': '#EF4444',
  Dream: '#F59E0B',
  Regular: '#3B82F6',
};

export default function StudentDrivesPrivacyPage() {
  const {
    drives,
    rules,
    student,
    skills,
    dpdp,
    toggleRevocation,
    notify,
    appendAudit,
  } = useAppState();

  const [appealFor, setAppealFor] = useState<Drive | null>(null);
  const [appealText, setAppealText] = useState('');
  const [appeals, setAppeals] = useState<Record<string, 'pending' | 'dismissed'>>({});
  const [applied, setApplied] = useState<string[]>([]);

  const evaluate = (drive: Drive) => {
    const checks: { label: string; ok: boolean; detail: string }[] = [
      {
        label: `CGPA ≥ ${drive.minCgpa.toFixed(1)}`,
        ok: student.cgpa >= drive.minCgpa,
        detail: `${student.cgpa}`,
      },
      {
        label: `Live KT ≤ ${rules.liveKtMax}`,
        ok: student.liveKt <= rules.liveKtMax,
        detail: `${student.liveKt} live`,
      },
      {
        label: `Dead KT ≤ ${rules.deadKtMax}`,
        ok: student.deadKt <= rules.deadKtMax,
        detail: `${student.deadKt} dead`,
      },
    ];
    if (drive.requiresSkill) {
      const skill = skills.find((row) => row.name === drive.requiresSkill?.skill);
      checks.push({
        label: `${drive.requiresSkill.skill} SHC ≥ ${drive.requiresSkill.minShc}%`,
        ok: (skill?.shc ?? 0) >= drive.requiresSkill.minShc,
        detail: `${skill?.shc ?? 0}% · ${skill?.state ?? 'not in graph'}`,
      });
    }
    if (rules.offerLock === 1) {
      checks.push({
        label: 'Single-offer lock',
        ok: !student.offer,
        detail: student.offer ? `offer held · ${student.offer}` : 'no offer held',
      });
    }
    return { checks, eligible: checks.every((check) => check.ok) };
  };

  const submitAppeal = () => {
    if (!appealFor) return;
    if (appealText.trim().length < 20) {
      notify('Add at least 20 characters of context for the T&P officer.', 'warn');
      return;
    }
    setAppeals((prev) => ({ ...prev, [appealFor.id]: 'pending' }));
    appendAudit({
      action: 'APPEAL_FILED',
      actor: `${student.name} · student`,
      summary: `Appeal filed against ${appealFor.company} · rule ${appealFor.ruleVersion} · “${appealText.slice(0, 68)}…”`,
    });
    notify('Appeal queued for human review — usually under 24 hours.', 'success');
    setAppealFor(null);
    setAppealText('');
  };

  const downloadData = () => {
    const payload = {
      dataPrincipal: { name: student.name, rollNo: student.rollNo, dob: student.dob },
      skills: skills.map((skill) => ({
        name: skill.name,
        shc: skill.shc,
        state: skill.state,
        evidence: skill.evidence.map((item) => item.label),
      })),
      consent: {
        accepted: dpdp.accepted,
        purposes: dpdp.purposes,
        revocations: dpdp.revocations,
        parentalToken: dpdp.parentalToken,
      },
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'sacchasathi-data-principal-export.json';
    anchor.click();
    URL.revokeObjectURL(url);
    notify('Data portability export downloaded (DPDP §11).', 'success');
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 7 · Student"
        title="Drives, rule reasons & privacy"
        description="Every pass/fail is explainable against the published rule version. If a rule is wrong for you, appeal it to a human. If a purpose is wrong, revoke it — the recruiter view changes immediately."
        actions={
          <>
            <Pill tone="brand">Rule {rules.version} · published {rules.effectiveFrom}</Pill>
            <NeuButton size="sm" icon={ShieldCheck} onClick={downloadData}>
              Download my data
            </NeuButton>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-3">
          {drives.map((drive) => {
            const { checks, eligible } = evaluate(drive);
            const appeal = appeals[drive.id];
            const appliedNow = applied.includes(drive.id);
            return (
              <NeuCard key={drive.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[12px] font-bold text-white"
                      style={{ backgroundColor: '#4F46E5' }}
                    >
                      {drive.company.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-[14px] font-bold text-ink">{drive.company}</h3>
                        <span
                          className="rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white"
                          style={{ backgroundColor: TIER_COLOR[drive.tier] }}
                        >
                          {drive.tier}
                        </span>
                        {drive.status === 'Clash' ? (
                          <span className="rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white" style={{ backgroundColor: '#EF4444' }}>
                            clash
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-ink-soft">
                        {drive.role} · {drive.ctc} · {drive.date} · {drive.slot}
                      </p>
                      <p className="text-[9.5px] text-ink-soft">
                        {drive.venue} · {drive.location} · bond {drive.bond}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    {eligible ? (
                      <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase" style={{ backgroundColor: '#10B981', color: '#FFFFFF' }}>
                        <Check size={10} /> Eligible
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase" style={{ backgroundColor: '#EF4444', color: '#FFFFFF' }}>
                        <X size={10} /> Blocked
                      </span>
                    )}
                    <span className="text-[9px] text-ink-soft">{drive.eligible} eligible · {drive.applicants} applied</span>
                  </div>
                </div>

                <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {checks.map((check) => (
                    <div
                      key={check.label}
                      className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
                      style={{ backgroundColor: 'var(--surface-alt)' }}
                    >
                      <span className="flex items-center gap-1.5 text-[10px] text-ink">
                        {check.ok ? (
                          <CheckCircle2 size={11} style={{ color: '#10B981' }} />
                        ) : (
                          <XCircle size={11} style={{ color: '#EF4444' }} />
                        )}
                        {check.label}
                      </span>
                      <span
                        className="tabular text-[9.5px] font-semibold"
                        style={{ color: check.ok ? 'var(--ink-soft)' : '#EF4444' }}
                      >
                        {check.detail}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[9px] text-ink-soft">
                    Rule {drive.ruleVersion} · reasons are versioned and immutable
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {appeal === 'pending' ? (
                      <Pill tone="observed">appeal under review</Pill>
                    ) : null}
                    {!eligible ? (
                      <NeuButton
                        size="xs"
                        variant="danger"
                        icon={AlertTriangle}
                        onClick={() => {
                          setAppealFor(drive);
                          setAppealText('');
                        }}
                      >
                        1-click appeal
                      </NeuButton>
                    ) : (
                      <NeuButton
                        size="xs"
                        variant={appliedNow ? 'surface' : 'primary'}
                        icon={appliedNow ? Check : ArrowRight}
                        onClick={() => {
                          setApplied((prev) => [...prev, drive.id]);
                          notify(`Application recorded for ${drive.company}. Your verified graph is attached.`, 'success');
                        }}
                      >
                        {appliedNow ? 'Applied' : 'Apply with verified graph'}
                      </NeuButton>
                    )}
                    <NeuButton size="xs" icon={FileText} onClick={() => notify('JD opened from the versioned drive record.', 'info')}>
                      JD
                    </NeuButton>
                  </div>
                </div>
              </NeuCard>
            );
          })}
        </div>

        <div className="space-y-4">
          <NeuCard>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="label-caps">DPDP consent status</p>
                <h3 className="mt-1 text-[14px] font-bold text-ink">Purpose-level control</h3>
              </div>
              <SkillStateBadge state={dpdp.accepted ? 'Verified' : 'Observed'} size="xs" />
            </div>

            <div className="mt-3 space-y-2">
              {[
                { key: 'recruiterDiscovery' as const, label: 'Recruiter discovery', desc: 'Verified skills visible in search' },
                { key: 'analytics' as const, label: 'Behavioural analytics', desc: 'Practice tracking & recommendations' },
                { key: 'credentialSharing' as const, label: 'Credential sharing', desc: 'Share W3C VCs with a drive' },
                { key: 'contactVisibility' as const, label: 'Contact visibility', desc: 'Show email/phone to shortlisted recruiters' },
              ].map((item) => (
                <div key={item.key} className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                  <NeuToggle
                    checked={!dpdp.revocations[item.key]}
                    onChange={() => toggleRevocation(item.key)}
                    label={item.label}
                    description={item.desc}
                    size="sm"
                    tone={dpdp.revocations[item.key] ? '#EF4444' : '#10B981'}
                    showStateText
                    disabled={item.key === 'analytics' && dpdp.minor}
                  />
                </div>
              ))}
            </div>

            {dpdp.minor ? (
              <div className="mt-2 flex items-start gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: '#EF4444' }}>
                <Lock size={12} className="mt-0.5 shrink-0 text-white" />
                <p className="text-[9.5px] leading-snug text-white">
                  Minor profile: behavioural analytics is locked by Rule 10 and cannot be enabled
                  from this screen.
                </p>
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-2">
              <NeuButton size="xs" icon={Download} onClick={downloadData}>
                Access (§11)
              </NeuButton>
              <NeuButton size="xs" icon={FileText} onClick={() => notify('Correction request logged for the academic office.', 'info')}>
                Correct
              </NeuButton>
              <NeuButton
                size="xs"
                variant="danger"
                icon={Trash2}
                onClick={() => {
                  toggleRevocation('analytics');
                  notify('Behavioural data erased; only credential hashes remain.', 'warn');
                }}
              >
                Erase behaviour
              </NeuButton>
            </div>

            <p className="mt-2 text-[9px] leading-snug text-ink-soft">
              Receipt {dpdp.parentalToken ? `· parental ${dpdp.parentalToken.slice(0, 14)}…` : '· standard notice'} · grievance
              response within 30 days.
            </p>
          </NeuCard>

          <NeuCard inset>
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} style={{ color: '#4F46E5' }} />
              <p className="text-[11px] font-bold text-ink">What a recruiter can see</p>
            </div>
            <div className="mt-2 space-y-1.5">
              {[
                { label: 'Verified skills + reason codes', on: !dpdp.revocations.recruiterDiscovery },
                { label: 'Evidence hashes & expiry', on: !dpdp.revocations.credentialSharing },
                { label: 'Contact details', on: !dpdp.revocations.contactVisibility },
                { label: 'Practice behaviour', on: !dpdp.revocations.analytics && !dpdp.minor },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-ink-soft">{row.label}</span>
                  <span className="font-bold" style={{ color: row.on ? '#10B981' : '#EF4444' }}>
                    {row.on ? 'shared' : 'withheld'}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[9px] leading-snug text-ink-soft">
              Toggling a purpose here immediately changes the recruiter search response — no cache
              to wait out.
            </p>
          </NeuCard>
        </div>
      </div>

      {appealFor ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(30, 27, 58, 0.45)' }}
          role="dialog"
          aria-modal="true"
          aria-label="File an appeal"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-lg p-5"
            style={{ backgroundColor: 'var(--surface)', borderRadius: 24, boxShadow: 'var(--out)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label-caps">Appeal · rule {appealFor.ruleVersion}</p>
                <h3 className="mt-1 text-[15px] font-bold text-ink">{appealFor.company}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAppealFor(null)}
                className="neu-btn flex h-8 w-8 items-center justify-center"
                aria-label="Close appeal"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mt-3 space-y-1.5">
              {evaluate(appealFor).checks
                .filter((check) => !check.ok)
                .map((check) => (
                  <p key={check.label} className="rounded-lg px-2.5 py-1.5 text-[10px]" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <span className="font-bold text-ink">Failing:</span> {check.label} — {check.detail}
                  </p>
                ))}
            </div>

            <label className="label-caps mt-3 block" htmlFor="appeal-reason">
              Why should a human review this?
            </label>
            <textarea
              id="appeal-reason"
              value={appealText}
              onChange={(event) => setAppealText(event.target.value)}
              rows={4}
              placeholder="e.g. Dead KT cleared on 2 Dec; result gazette attached. Docker artefact is in the lab repository…"
              className="mt-1.5 w-full resize-y rounded-xl px-3 py-2 text-[11px] leading-relaxed text-ink outline-none"
              style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)' }}
            />
            <p className="mt-1 text-[9px] text-ink-soft">
              Appeals go to a named T&P officer and are hashed into the audit ledger.
            </p>

            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <NeuButton size="sm" onClick={() => setAppealFor(null)}>
                Cancel
              </NeuButton>
              <NeuButton size="sm" variant="primary" onClick={submitAppeal}>
                Submit appeal
              </NeuButton>
            </div>
          </motion.div>
        </div>
      ) : null}
    </motion.div>
  );
}

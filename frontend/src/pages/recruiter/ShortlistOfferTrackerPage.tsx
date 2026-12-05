import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Braces,
  Briefcase,
  Check,
  ClipboardCopy,
  Download,
  FilePlus2,
  Lock,
  Send,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { TALENT_POOL, sha256Hex, STATE_META } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import type { PipelineStage, TalentCandidate } from '../../types/sacchasathi';
import { NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { NeuSlider } from '../../components/ui/NeuSlider';

const STAGES: PipelineStage[] = ['Applied', 'Shortlisted', 'Interview', 'Offer'];

const NEXT_STAGE: Record<PipelineStage, PipelineStage | null> = {
  Applied: 'Shortlisted',
  Shortlisted: 'Interview',
  Interview: 'Offer',
  Offer: null,
};

const SKILL_SUGGESTIONS = ['Python', 'SQL', 'React', 'FastAPI', 'Docker', 'System Design', 'GenAI'];

export default function ShortlistOfferTrackerPage() {
  const {
    shortlist,
    pipeline,
    advanceStage,
    offers,
    recordOffer,
    notify,
    appendAudit,
    student,
  } = useAppState();

  const [jd, setJd] = useState({
    company: 'FinEdge Systems',
    role: 'Backend Engineer',
    ctc: '₹14.5 LPA',
    skills: 'Python, FastAPI, Docker',
    minShc: 70,
    tier: 'Super-Dream',
  });
  const [submittedJds, setSubmittedJds] = useState<
    { id: string; company: string; role: string; matched: number; skills: string[] }[]
  >([]);
  const [selectedId, setSelectedId] = useState('t-ananya');

  const candidates = useMemo(() => TALENT_POOL.filter((c) => c.collegeId === 'dj'), []);
  const selected = candidates.find((c) => c.id === selectedId) ?? candidates[0];

  const vcJson = useMemo(() => {
    const credential = {
      '@context': ['https://www.w3.org/ns/credentials/v2'],
      id: selected.vcId,
      type: ['VerifiableCredential', 'SacchaSkillGraph'],
      issuer: {
        id: 'did:web:djsce.edu.in',
        name: 'DJSCE Training & Placement Cell',
      },
      issuanceDate: '2026-12-01T09:12:00Z',
      expirationDate: '2027-12-01T09:12:00Z',
      credentialSubject: {
        id: `did:key:z6Mk${sha256Hex(selected.id).slice(0, 20)}`,
        name: selected.name,
        branch: selected.branch,
        cgpa: selected.cgpa,
        verifiedCoverage: selected.coverage / 100,
        skills: selected.verifiedSkills.map((skill) => ({
          name: skill.name,
          sacchaHybridConfidence: skill.shc / 100,
          state: skill.state,
          officerApproved: true,
        })),
        reasonCodes: selected.reasonCodes,
        consentRef: 'DPDP-Rules-2025/NTC-2026-DJSCE-0114',
      },
      proof: {
        type: 'Ed25519Signature2020',
        created: '2026-12-01T09:12:01Z',
        verificationMethod: 'did:web:djsce.edu.in#tpo-key-1',
        proofPurpose: 'assertionMethod',
        proofValue: `z${sha256Hex(selected.vcId).slice(0, 44)}`,
      },
    };
    return JSON.stringify(credential, null, 2);
  }, [selected]);

  const submitJd = () => {
    const skills = jd.skills
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean);
    if (!jd.company.trim() || !jd.role.trim() || !skills.length) {
      notify('Company, role and at least one must-have skill are required.', 'warn');
      return;
    }
    const matched = candidates.filter((candidate) =>
      skills.every((skillName) => {
        const row = candidate.verifiedSkills.find((item) => item.name === skillName);
        return (row?.shc ?? 0) >= jd.minShc;
      }),
    ).length;
    const id = `JD-${2027}-${String(submittedJds.length + 1).padStart(3, '0')}`;
    setSubmittedJds((prev) => [{ id, company: jd.company, role: jd.role, matched, skills }, ...prev]);
    appendAudit({
      action: 'SHORTLIST',
      actor: `Recruiter · ${jd.company}`,
      summary: `${id} submitted · ${jd.role} · ${skills.join(' + ')} ≥ ${jd.minShc}% · ${matched} verified matches`,
    });
    notify(`${id} indexed — ${matched} candidates clear all must-haves at ${jd.minShc}%.`, 'success');
  };

  const downloadVc = () => {
    const blob = new Blob([vcJson], { type: 'application/ld+json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${selected.name.replace(/\s+/g, '_')}_credential.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify('Verifiable Credential JSON downloaded.', 'success');
  };

  const releaseOffer = (candidate: TalentCandidate) => {
    recordOffer(candidate.id, `${jd.company} · ${jd.ctc}`);
    notify(`Offer released to ${candidate.name} · ${jd.company} · ${jd.ctc}`, 'success');
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 14 · Recruiter"
        title="JD submission, shortlist & offer tracker"
        description="Submit a JD, see the verified match count, inspect the exact W3C credential behind a candidate, and move them through the pipeline — with every stage change written to the ledger."
        actions={
          <>
            <Pill tone="verified">
              {shortlist.length} shortlisted · {Object.keys(offers).length} offers
            </Pill>
            <Pill tone="brand">verified partner · DJSCE</Pill>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <NeuCard>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="label-caps">JD submission</p>
                <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                  <Briefcase size={14} /> New role brief
                </h3>
              </div>
              <SkillPill />
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                { key: 'company' as const, label: 'Company', placeholder: 'FinEdge Systems' },
                { key: 'role' as const, label: 'Role', placeholder: 'Backend Engineer' },
                { key: 'ctc' as const, label: 'CTC', placeholder: '₹14.5 LPA' },
                { key: 'tier' as const, label: 'Tier', placeholder: 'Super-Dream' },
              ].map((field) => (
                <label key={field.key} className="text-[9px] font-bold uppercase tracking-wide text-ink-soft">
                  {field.label}
                  <input
                    value={jd[field.key]}
                    onChange={(event) => setJd((prev) => ({ ...prev, [field.key]: event.target.value }))}
                    placeholder={field.placeholder}
                    className="mt-1 w-full rounded-xl px-2.5 py-2 text-[11px] font-semibold normal-case tracking-normal text-ink outline-none"
                    style={{ backgroundColor: 'var(--surface-alt)' }}
                  />
                </label>
              ))}
            </div>

            <label className="mt-2 block text-[9px] font-bold uppercase tracking-wide text-ink-soft">
              Must-have skills (comma separated)
              <input
                value={jd.skills}
                onChange={(event) => setJd((prev) => ({ ...prev, skills: event.target.value }))}
                className="mt-1 w-full rounded-xl px-2.5 py-2 text-[11px] font-semibold normal-case tracking-normal text-ink outline-none"
                style={{ backgroundColor: 'var(--surface-alt)' }}
              />
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {SKILL_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() =>
                    setJd((prev) => ({
                      ...prev,
                      skills: prev.skills
                        .split(',')
                        .map((item) => item.trim())
                        .filter(Boolean)
                        .includes(suggestion)
                        ? prev.skills
                        : `${prev.skills}, ${suggestion}`,
                    }))
                  }
                  className="rounded-full px-2 py-0.5 text-[8.5px] font-semibold text-ink-soft"
                  style={{ backgroundColor: 'var(--surface-alt)' }}
                >
                  + {suggestion}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <NeuSlider
                label="Minimum SHC per must-have"
                value={jd.minShc}
                min={40}
                max={95}
                step={5}
                onChange={(value) => setJd((prev) => ({ ...prev, minShc: value }))}
                format={(value) => `${value}%`}
                tone="#10B981"
                hint="Below 70% the credential is evidence-linked, not verified — ask for a viva."
              />
            </div>

            <NeuButton variant="primary" size="md" full icon={FilePlus2} className="mt-1" onClick={submitJd}>
              Submit JD &amp; count matches
            </NeuButton>

            {submittedJds.length ? (
              <div className="mt-2.5 space-y-1.5">
                {submittedJds.slice(0, 3).map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <div className="min-w-0">
                      <p className="truncate text-[9.5px] font-bold text-ink">
                        {row.id} · {row.company}
                      </p>
                      <p className="truncate text-[8.5px] text-ink-soft">{row.skills.join(' · ')}</p>
                    </div>
                    <span className="shrink-0 rounded-full px-2 py-0.5 text-[8px] font-bold text-white" style={{ backgroundColor: '#10B981' }}>
                      {row.matched} matches
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </NeuCard>

          <NeuCard>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="label-caps">Credential inspector</p>
                <h3 className="mt-1 flex items-center gap-1.5 text-[14px] font-bold text-ink">
                  <Braces size={13} /> W3C VC JSON
                </h3>
              </div>
              <select
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                className="rounded-xl px-2 py-1.5 text-[10px] font-semibold text-ink outline-none"
                style={{ backgroundColor: 'var(--surface-alt)' }}
                aria-label="Select candidate credential"
              >
                {candidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              <Pill tone="verified">
                <BadgeCheck size={10} /> issuer DJSCE
              </Pill>
              <Pill tone="brand">{selected.verifiedSkills.length} skills</Pill>
              <Pill tone="evidence">expires 2027-12-01</Pill>
            </div>

            <pre
              className="mt-2.5 max-h-[290px] overflow-auto rounded-xl p-3 font-mono text-[8.5px] leading-relaxed text-ink-soft"
              style={{ backgroundColor: 'var(--surface-alt)' }}
            >
              {vcJson}
            </pre>

            <div className="mt-2 flex flex-wrap gap-2">
              <NeuButton
                size="sm"
                icon={ClipboardCopy}
                onClick={() => {
                  void navigator.clipboard?.writeText(vcJson);
                  notify('Credential JSON copied — verifiable offline.', 'info');
                }}
              >
                Copy JSON
              </NeuButton>
              <NeuButton size="sm" variant="primary" icon={Download} onClick={downloadVc}>
                Download
              </NeuButton>
            </div>
            <p className="mt-1.5 text-[9px] leading-snug text-ink-soft">
              Verify by hashing the subject and checking the Ed25519 proof against{' '}
              <span className="font-mono">did:web:djsce.edu.in#tpo-key-1</span>.
            </p>
          </NeuCard>
        </div>

        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">Pipeline</p>
              <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                <Users size={14} /> {Object.keys(pipeline).length} candidates tracked
              </h3>
            </div>
            <Pill tone="observed">offer lock enforced</Pill>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {STAGES.map((stage) => {
              const list = candidates.filter((candidate) => pipeline[candidate.id] === stage);
              return (
                <div key={stage} className="rounded-2xl px-2.5 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">{stage}</p>
                    <span className="tabular rounded-full px-1.5 text-[8.5px] font-bold" style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}>
                      {list.length}
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-1.5">
                    {list.map((candidate) => {
                      const next = NEXT_STAGE[pipeline[candidate.id]];
                      const offer = offers[candidate.id];
                      return (
                        <motion.div
                          key={candidate.id}
                          layout
                          className="rounded-xl px-2.5 py-2"
                          style={{ backgroundColor: 'var(--surface)', boxShadow: 'var(--out-sm)' }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[8px] font-bold text-white" style={{ backgroundColor: '#4F46E5' }}>
                                {candidate.initials}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[9.5px] font-bold text-ink">{candidate.name}</p>
                                <p className="text-[8px] text-ink-soft">
                                  {candidate.coverage}% coverage · {candidate.cgpa} CGPA
                                </p>
                              </div>
                            </div>
                            <span className="tabular text-[9px] font-bold" style={{ color: STATE_META[candidate.verifiedSkills[0].state].color }}>
                              {candidate.verifiedSkills[0].shc}%
                            </span>
                          </div>

                          {offer ? (
                            <p className="mt-1 rounded px-1.5 py-0.5 text-[8px] font-bold text-white" style={{ backgroundColor: '#10B981' }}>
                              {offer}
                            </p>
                          ) : null}

                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {next && next !== 'Offer' ? (
                              <NeuButton size="xs" icon={ArrowRight} onClick={() => advanceStage(candidate.id, next)}>
                                → {next}
                              </NeuButton>
                            ) : null}
                            {next === 'Offer' ? (
                              <NeuButton size="xs" variant="success" icon={Send} onClick={() => releaseOffer(candidate)}>
                                Release offer
                              </NeuButton>
                            ) : null}
                            {pipeline[candidate.id] === 'Offer' && !offer ? (
                              <NeuButton size="xs" variant="success" icon={Lock} onClick={() => releaseOffer(candidate)}>
                                Lock offer
                              </NeuButton>
                            ) : null}
                          </div>
                        </motion.div>
                      );
                    })}
                    {!list.length ? (
                      <p className="px-1 py-2 text-[9px] text-ink-soft">Empty</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <p className="text-[9px] font-bold uppercase tracking-wide text-ink-soft">Shortlist</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {shortlist.length ? (
                shortlist.map((id) => {
                  const candidate = TALENT_POOL.find((row) => row.id === id);
                  return (
                    <span key={id} className="rounded-full px-2 py-0.5 text-[8.5px] font-semibold text-white" style={{ backgroundColor: '#4F46E5' }}>
                      {candidate?.name ?? id}
                    </span>
                  );
                })
              ) : (
                <span className="text-[9px] text-ink-soft">No candidates shortlisted yet.</span>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <Check size={11} className="mt-0.5 shrink-0" style={{ color: '#10B981' }} />
            <p className="text-[9px] leading-snug text-ink-soft">
              Offers are countersigned by {student.name.split(' ')[0]}’s T&amp;P cell and apply the
              single-offer lock; the student can appeal a lock from screen 7.
            </p>
          </div>
        </NeuCard>
      </div>
    </motion.div>
  );
}

function SkillPill() {
  return (
    <span className="flex items-center gap-1 rounded-full px-2 py-1 text-[8.5px] font-bold uppercase tracking-wide" style={{ backgroundColor: 'var(--surface-alt)', color: 'var(--ink-soft)' }}>
      <BadgeCheck size={10} /> verified only
    </span>
  );
}

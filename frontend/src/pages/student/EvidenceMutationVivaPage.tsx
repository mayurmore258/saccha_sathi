import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  Braces,
  Check,
  Fingerprint,
  Github,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GITHUB_COMMITS,
  LAB_PROOFS,
  REACT_VIVA_QUESTIONS,
  RESEARCH_REFS,
  STATE_META,
  VIVA_QUESTIONS,
  sha256Hex,
} from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { MiniBar, NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { ShcRadialGauge } from '../../components/ui/ShcRadialGauge';
import { SkillStateBadge } from '../../components/ui/SkillStateBadge';

type Tab = 'github' | 'proofs' | 'viva';
type Target = 'fastapi' | 'react';

const TABS: { id: Tab; label: string }[] = [
  { id: 'github', label: 'GitHub attribution' },
  { id: 'proofs', label: 'Lab & certificate proofs' },
  { id: 'viva', label: 'Live mutation viva' },
];

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function EvidenceMutationVivaPage() {
  const { skills, getSkill, passViva, notify } = useAppState();
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>('github');
  const [target, setTarget] = useState<Target>('fastapi');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(120);
  const [score, setScore] = useState<number | null>(null);

  const questions = target === 'fastapi' ? VIVA_QUESTIONS : REACT_VIVA_QUESTIONS;
  const skill = getSkill(target);
  const alreadyVerified = skill?.state === 'Verified';
  const authored = GITHUB_COMMITS.filter((commit) => commit.authored).length;
  const authorshipPct = Math.round((authored / GITHUB_COMMITS.length) * 100);

  useEffect(() => {
    setAnswers({});
    setScore(null);
    setRunning(false);
    setSeconds(120);
  }, [target]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (seconds === 0 && running) {
      setRunning(false);
      notify('Time is up — submit the attempt to see the mutation verdict.', 'warn');
    }
  }, [seconds, running, notify]);

  const startTimer = () => {
    setAnswers({});
    setScore(null);
    setSeconds(120);
    setRunning(true);
    setTab('viva');
  };

  const submit = () => {
    const answered = questions.filter((q) => answers[q.id] !== undefined).length;
    if (answered < questions.length) {
      notify(`Answer all ${questions.length} mutations before submitting.`, 'warn');
      return;
    }
    const correct = questions.filter((q) => answers[q.id] === q.answer).length;
    const ratio = correct / questions.length;
    setScore(correct);
    setRunning(false);
    if (ratio >= 2 / 3) {
      // Calibrated viva scores: FastAPI → 88%, React → 82% as shown in the deck.
      passViva(target, target === 'fastapi' ? 0.86 : 0.64);
    } else {
      notify(
        `Viva failed — ${correct}/${questions.length}. The SHC stays at ${skill?.shc ?? 0}% and no credential is signed.`,
        'error',
      );
    }
  };

  const vcJson = useMemo(() => {
    if (!skill) return '';
    const credential = {
      '@context': ['https://www.w3.org/ns/credentials/v2'],
      id: `urn:uuid:${sha256Hex(`${skill.id}-${skill.shc}`).slice(0, 8)}-${skill.id}`,
      type: ['VerifiableCredential', 'SkillEvidenceCredential'],
      issuer: {
        id: 'did:web:djsce.edu.in',
        name: 'Dwarkadas J. Sanghvi College of Engineering',
      },
      issuanceDate: new Date().toISOString(),
      expirationDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString(),
      credentialSubject: {
        id: 'did:key:z6MkrahulDeshmukh',
        skill: skill.name,
        escoSkill: skill.esco ?? null,
        sacchaHybridConfidence: skill.shc / 100,
        state: skill.state,
        evidence: skill.evidence.map((item) => ({
          type: item.source,
          label: item.label,
          authorship: item.a,
          quality: item.q,
          ageMonths: item.deltaT,
        })),
        vivaScore: skill.viva,
      },
      proof: {
        type: 'Ed25519Signature2020',
        created: new Date().toISOString(),
        verificationMethod: 'did:web:djsce.edu.in#tpo-key-1',
        proofPurpose: 'assertionMethod',
        proofValue: `z${sha256Hex(`${skill.id}${skill.shc}${skill.viva}`).slice(0, 40)}`,
      },
    };
    return JSON.stringify(credential, null, 2);
  }, [skill]);

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 4 · Student"
        title="Evidence & live mutation viva"
        description="Read-only repository parsing, commit-author attribution, AST diffing and a two-minute mutation viva — the only path from a claim to a signed credential. AI-code detectors are deliberately off."
        actions={
          <>
            <div className="flex items-center gap-1 rounded-2xl p-1" style={{ backgroundColor: 'var(--surface-alt)' }}>
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className="rounded-xl px-3 py-1.5 text-[10.5px] font-semibold transition-colors"
                  style={
                    tab === item.id
                      ? { backgroundColor: '#4F46E5', color: '#FFFFFF' }
                      : { color: 'var(--ink-soft)' }
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
            <NeuButton size="sm" icon={Github} onClick={startTimer}>
              Start viva
            </NeuButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Commits parsed', value: '14', sub: 'read-only GitHub OAuth scope', color: '#4F46E5' },
          { label: 'Authored by Rahul', value: '2 / 14', sub: `${authorshipPct}% raw · 15% AST-weighted`, color: '#3B82F6' },
          { label: 'AI-detector penalty', value: '0%', sub: 'Pan et al., ICSE-SEET 2024', color: '#8E8AA8' },
          { label: 'Viva gate', value: '2 / 3', sub: 'mutations needed to sign a VC', color: '#10B981' },
        ].map((stat) => (
          <NeuCard key={stat.label} className="!p-4">
            <p className="label-caps">{stat.label}</p>
            <p className="tabular mt-1.5 text-[22px] font-bold leading-none" style={{ color: stat.color }}>
              {stat.value}
            </p>
            <p className="mt-1.5 text-[10px] leading-snug text-ink-soft">{stat.sub}</p>
          </NeuCard>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <NeuCard className="min-h-[420px]">
          {/* Keyed fade-in only: no exit dependency, so tab switches can never stall. */}
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
              {tab === 'github' ? (
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="label-caps">Read-only artefact parser</p>
                      <h3 className="mt-1 flex items-center gap-2 text-[15px] font-bold text-ink">
                        <Github size={16} /> github/rahul-ds/placement-api
                      </h3>
                      <p className="mt-0.5 text-[10.5px] text-ink-soft">
                        fork of fastapi-templates/boilerplate · default branch main · 14 commits
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Pill tone="evidence">scope: public_repo · read</Pill>
                      <span className="text-[9px] text-ink-soft">no clone, no code retained</span>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <div className="rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                      <p className="label-caps">Commit authorship</p>
                      <p className="tabular mt-1 text-[17px] font-bold" style={{ color: '#F59E0B' }}>
                        {authorshipPct}%
                      </p>
                      <p className="text-[9px] text-ink-soft">2 of 14 commits</p>
                    </div>
                    <div className="rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                      <p className="label-caps">AST verdict</p>
                      <p className="mt-1 text-[12px] font-bold text-ink">2 functions edited</p>
                      <p className="text-[9px] text-ink-soft">boilerplate 88% · licence intact</p>
                    </div>
                    <div className="rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                      <p className="label-caps">Test evidence</p>
                      <p className="mt-1 text-[12px] font-bold" style={{ color: '#EF4444' }}>
                        coverage 0%
                      </p>
                      <p className="text-[9px] text-ink-soft">no tests authored in this repo</p>
                    </div>
                  </div>

                  <div className="mt-3 max-h-[240px] overflow-y-auto rounded-xl" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <table className="w-full text-left">
                      <thead className="sticky top-0" style={{ backgroundColor: 'var(--surface-alt)' }}>
                        <tr className="text-[8.5px] uppercase tracking-wider text-ink-soft">
                          <th className="px-3 py-2 font-bold">SHA</th>
                          <th className="px-2 py-2 font-bold">Commit</th>
                          <th className="px-2 py-2 font-bold">Author</th>
                          <th className="px-2 py-2 font-bold">AST</th>
                          <th className="px-3 py-2 text-right font-bold">Attribution</th>
                        </tr>
                      </thead>
                      <tbody>
                        {GITHUB_COMMITS.map((commit) => (
                          <tr key={commit.sha} className="border-t text-[10px]" style={{ borderColor: 'var(--shadow-dark)' }}>
                            <td className="px-3 py-1.5 font-mono text-[9px] text-ink-soft">{commit.sha}</td>
                            <td className="px-2 py-1.5 text-ink">{commit.msg}</td>
                            <td className="px-2 py-1.5 text-ink-soft">{commit.author}</td>
                            <td className="px-2 py-1.5">
                              <span
                                className="rounded px-1.5 py-0.5 text-[8px] font-bold uppercase"
                                style={
                                  commit.ast === 'clean'
                                    ? { backgroundColor: '#10B981', color: '#FFFFFF' }
                                    : { backgroundColor: 'var(--surface)', color: 'var(--ink-soft)' }
                                }
                              >
                                {commit.ast}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <span
                                className="text-[9px] font-bold"
                                style={{ color: commit.authored ? '#10B981' : 'var(--ink-soft)' }}
                              >
                                {commit.authored ? 'Rahul' : 'upstream'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" style={{ color: '#F59E0B' }} />
                    <p className="text-[10px] leading-snug text-ink-soft">
                      <span className="font-bold text-ink">Why not an AI detector?</span>{' '}
                      {RESEARCH_REFS.find((ref) => ref.id === 'pan')?.takeaway}
                    </p>
                  </div>
                </div>
              ) : null}

              {tab === 'proofs' ? (
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="label-caps">Non-code proof</p>
                      <h3 className="mt-1 text-[15px] font-bold text-ink">Lab, faculty and issuer-signed artefacts</h3>
                      <p className="mt-0.5 text-[10.5px] text-ink-soft">
                        Certificates are capped at 25% of a skill — they can open a graph, never
                        close it.
                      </p>
                    </div>
                    <Pill tone="observed">certificate channel cap 0.25</Pill>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {LAB_PROOFS.map((proof) => (
                      <div key={proof.id} className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[12px] font-bold text-ink">{proof.title}</p>
                            <p className="text-[10px] text-ink-soft">{proof.institution}</p>
                          </div>
                          <div className="text-right">
                            <p className="tabular text-[10px] font-semibold text-ink">{proof.date}</p>
                            <p className="font-mono text-[9px] text-ink-soft">sha256 {proof.hash}</p>
                          </div>
                        </div>
                        <p className="mt-1.5 text-[10px] leading-snug text-ink-soft">{proof.verdict}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <div className="flex items-center gap-2">
                      <Lock size={12} style={{ color: '#4F46E5' }} />
                      <p className="text-[10.5px] font-bold text-ink">What the parser stores</p>
                    </div>
                    <p className="mt-1 text-[10px] leading-relaxed text-ink-soft">
                      A salted SHA-256 hash of the file plus the issuer signature. The raw PDF never
                      leaves the student’s device; the T&P cell and recruiters only see the hash and
                      the verdict.
                    </p>
                  </div>
                </div>
              ) : null}

              {tab === 'viva' ? (
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="label-caps">Live mutation viva · 2 minutes</p>
                      <h3 className="mt-1 text-[15px] font-bold text-ink">
                        Mutate the code you claim to have written
                      </h3>
                      <p className="mt-0.5 max-w-xl text-[10.5px] leading-snug text-ink-soft">
                        Three mutations, no autocomplete, no AI assistant. Two correct answers
                        clears the gate; the officer co-signs the resulting credential.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--surface-alt)' }}>
                      {(['fastapi', 'react'] as Target[]).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setTarget(option)}
                          className="rounded-lg px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide"
                          style={
                            target === option
                              ? { backgroundColor: '#4F46E5', color: '#FFFFFF' }
                              : { color: 'var(--ink-soft)' }
                          }
                        >
                          {option === 'fastapi' ? 'FastAPI 15%' : 'React 50%'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full"
                        style={{ backgroundColor: running ? '#EF4444' : '#4F46E5' }}
                      >
                        <Timer size={14} className="text-white" />
                      </span>
                      <div>
                        <p className="tabular text-[14px] font-bold text-ink">{formatTime(seconds)}</p>
                        <p className="text-[9px] uppercase tracking-wide text-ink-soft">
                          {running ? 'viva in progress' : alreadyVerified ? 'gate already cleared' : 'not started'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone={alreadyVerified ? 'verified' : 'observed'}>
                        {target === 'fastapi' ? 'FastAPI' : 'React'} · {skill?.shc ?? 0}% · {skill?.state}
                      </Pill>
                      <NeuButton
                        size="sm"
                        variant={running ? 'surface' : 'primary'}
                        icon={running ? RotateCcw : Play}
                        onClick={() => {
                          if (running) {
                            setRunning(false);
                            setAnswers({});
                            setSeconds(120);
                            setScore(null);
                          } else {
                            startTimer();
                          }
                        }}
                      >
                        {running ? 'Restart' : alreadyVerified ? 'Re-run viva' : 'Start 2-min viva'}
                      </NeuButton>
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <motion.div
                      animate={{ width: `${(seconds / 120) * 100}%` }}
                      transition={{ ease: 'linear', duration: 0.9 }}
                      className="h-2 rounded-full"
                      style={{ backgroundColor: seconds < 30 ? '#EF4444' : '#4F46E5' }}
                    />
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {questions.map((question, index) => (
                      <div key={question.id} className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                        <div className="flex items-start gap-2">
                          <span
                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
                            style={{ backgroundColor: '#4F46E5' }}
                          >
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold leading-snug text-ink">{question.prompt}</p>
                            <p className="mt-0.5 text-[9px] italic text-ink-soft">Hint: {question.hint}</p>
                            <div className="mt-2 space-y-1.5">
                              {question.options.map((option, optionIndex) => {
                                const chosen = answers[question.id] === optionIndex;
                                return (
                                  <button
                                    key={option}
                                    type="button"
                                    disabled={!running && score === null}
                                    onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))}
                                    className="flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left text-[10px] leading-snug transition-all disabled:opacity-60"
                                    style={{
                                      backgroundColor: chosen ? '#4F46E5' : 'var(--surface)',
                                      color: chosen ? '#FFFFFF' : 'var(--ink)',
                                      boxShadow: chosen ? 'none' : 'var(--out-sm)',
                                    }}
                                  >
                                    <span
                                      className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full border-2"
                                      style={{ borderColor: chosen ? '#FFFFFF' : 'var(--ink-soft)' }}
                                    />
                                    {option}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <NeuButton variant="success" size="md" icon={Check} onClick={submit} disabled={score !== null}>
                      Submit viva
                    </NeuButton>
                    <span className="text-[10px] text-ink-soft">
                      {Object.keys(answers).length}/{questions.length} answered
                    </span>
                    {score !== null ? (
                      <span
                        className="rounded-full px-2.5 py-1 text-[10px] font-bold"
                        style={{
                          backgroundColor: score >= 2 ? '#10B981' : '#EF4444',
                          color: '#FFFFFF',
                        }}
                      >
                        {score}/{questions.length} mutations · {score >= 2 ? 'passed' : 'failed'}
                      </span>
                    ) : null}
                  </div>

                  {score !== null && score < 2 ? (
                    <p className="mt-2 rounded-xl px-3 py-2 text-[10px] leading-snug" style={{ backgroundColor: '#EF4444', color: '#FFFFFF' }}>
                      The credential stays unsigned. Retry when ready — no penalty is recorded for a
                      single failed attempt, but a repeated failure adds a doubt term to SHC.
                    </p>
                  ) : null}
                </div>
              ) : null}
          </motion.div>
        </NeuCard>

        <div className="space-y-4">
          <NeuCard>
            <p className="label-caps">Confidence impact</p>
            <div className="mt-2 flex items-center justify-center">
              <ShcRadialGauge
                value={skill?.shc ?? 0}
                state={skill?.state ?? 'Claimed'}
                size={150}
                caption={
                  target === 'fastapi'
                    ? 'FastAPI · forked repo, 15% authorship'
                    : 'React · authored repo, 62% authorship'
                }
              />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { label: 'Before', value: target === 'fastapi' ? '15%' : '50%' },
                { label: 'Viva T', value: `${Math.round((skill?.viva ?? 0) * 100)}%` },
                { label: 'Now', value: `${skill?.shc ?? 0}%` },
              ].map((row) => (
                <div key={row.label} className="rounded-lg px-2 py-1.5 text-center" style={{ backgroundColor: 'var(--surface-alt)' }}>
                  <p className="text-[8px] font-bold uppercase tracking-wide text-ink-soft">{row.label}</p>
                  <p className="tabular text-[13px] font-bold text-ink">{row.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <SkillStateBadge state={skill?.state ?? 'Claimed'} />
            </div>
            <p className="mt-2 text-[10px] leading-snug text-ink-soft">
              Passing the viva lifts {target === 'fastapi' ? 'FastAPI from 15% to 88%' : 'React from 50% to 82%'} —
              instantly reflected on the skill graph, the dynamic resume and recruiter search.
            </p>
            <NeuButton
              size="sm"
              full
              className="mt-3"
              icon={ArrowUpRight}
              onClick={() => navigate('/student/skills')}
            >
              See it on the skill graph
            </NeuButton>
          </NeuCard>

          <NeuCard inset>
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} style={{ color: '#10B981' }} />
              <p className="text-[11px] font-bold text-ink">What gets signed</p>
            </div>
            <div className="mt-2 space-y-1.5">
              {[
                'Issuer DID · did:web:djsce.edu.in',
                'Evidence hashes + authorship ratio',
                'Viva score + officer co-signature',
                'Expiry from skill half-life',
              ].map((line) => (
                <div key={line} className="flex items-center gap-1.5 text-[10px] text-ink-soft">
                  <Check size={10} style={{ color: '#10B981' }} /> {line}
                </div>
              ))}
            </div>
          </NeuCard>

          <NeuCard>
            <div className="flex items-center gap-2">
              <Braces size={14} style={{ color: '#4F46E5' }} />
              <p className="text-[11px] font-bold text-ink">Credential preview</p>
            </div>
            <pre
              className="mt-2 max-h-[180px] overflow-auto rounded-xl p-2.5 font-mono text-[8px] leading-relaxed text-ink-soft"
              style={{ backgroundColor: 'var(--surface-alt)' }}
            >
              {vcJson}
            </pre>
            <div className="mt-2 flex items-center gap-1.5">
              <Fingerprint size={11} style={{ color: '#8E8AA8' }} />
              <p className="text-[9px] text-ink-soft">
                {skill?.state === 'Verified' ? 'Signed & verifiable' : 'Draft — viva pending'}
              </p>
            </div>
          </NeuCard>
        </div>
      </div>

      <NeuCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="label-caps">Signal hygiene</p>
            <h3 className="mt-1 text-[14px] font-bold text-ink">
              Claims vs. evidence, side by side
            </h3>
          </div>
          <Pill tone="brand">5-state lifecycle</Pill>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {(['Claimed', 'Observed', 'Evidence-linked', 'Verified', 'Expired'] as const).map((state) => (
            <div key={state} className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
              <SkillStateBadge state={state} size="xs" />
              <p className="mt-1.5 text-[9.5px] leading-snug text-ink-soft" style={{ color: 'var(--ink-soft)' }}>
                {STATE_META[state].description}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {skills.map((row) => (
            <div key={row.id} className="flex min-w-[130px] flex-1 items-center gap-2">
              <span className="w-20 truncate text-[10px] font-semibold text-ink">{row.name}</span>
              <div className="flex-1">
                <MiniBar value={row.shc} color={STATE_META[row.state].color} height={6} />
              </div>
              <span className="tabular text-[9.5px] font-bold" style={{ color: STATE_META[row.state].color }}>
                {row.shc}%
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[9px] text-ink-soft">
          <BadgeCheck size={11} style={{ color: '#10B981' }} />
          Every bar above is computed from this page’s evidence — no server call.
        </div>
      </NeuCard>
    </motion.div>
  );
}

import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  BrainCircuit,
  Check,
  CircleCheck,
  Code2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  Terminal,
  Timer,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  APTITUDE_QUESTIONS,
  CODING_CHALLENGES,
  DRIVES,
  INTERVIEW_QUESTIONS,
} from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { MiniBar, NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { SkillStateBadge } from '../../components/ui/SkillStateBadge';

const ROUNDS = [
  { id: 1, label: 'Aptitude', detail: '5 questions · 8 min', icon: BrainCircuit },
  { id: 2, label: 'Coding sandbox', detail: '1 problem · auto-graded', icon: Code2 },
  { id: 3, label: 'Role interview', detail: '4 prompts · keyword rubric', icon: Target },
];

export default function MockDriveArenaPage() {
  const { mockDrive, recordDriveRound, student, notify } = useAppState();
  const navigate = useNavigate();
  const drive = DRIVES[0];
  const challenge = CODING_CHALLENGES[0];

  const [activeRound, setActiveRound] = useState(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [code, setCode] = useState(challenge.starter);
  const [testLog, setTestLog] = useState<{ passed: boolean; got: string | number }[] | null>(null);
  const [interviewAnswers, setInterviewAnswers] = useState<Record<string, string>>({});
  const [interviewScores, setInterviewScores] = useState<Record<string, number>>({});

  const aptitudeScore = mockDrive.aptitude;
  const codingScore = mockDrive.coding;
  const interviewScore = mockDrive.interview;
  const complete = aptitudeScore !== null && codingScore !== null && interviewScore !== null;
  const overall = complete
    ? Math.round(((aptitudeScore ?? 0) + (codingScore ?? 0) + (interviewScore ?? 0)) / 3)
    : 0;

  const reportData = [
    { round: 'Aptitude', score: aptitudeScore ?? 0, color: '#4F46E5' },
    { round: 'Coding', score: codingScore ?? 0, color: '#3B82F6' },
    { round: 'Interview', score: interviewScore ?? 0, color: '#10B981' },
  ];

  const strengths = useMemo(() => {
    if (!complete) return [];
    return [...reportData].sort((a, b) => b.score - a.score);
  }, [complete, reportData]);

  const submitAptitude = () => {
    if (Object.keys(answers).length < 5) {
      notify('Answer all five aptitude questions before submitting.', 'warn');
      return;
    }
    const questions = APTITUDE_QUESTIONS.slice(0, 5);
    const correct = questions.filter((q) => answers[q.id] === q.answer).length;
    const score = Math.round((correct / questions.length) * 100);
    recordDriveRound('aptitude', score);
    notify(`Aptitude submitted — ${correct}/5 (${score}%). Round 2 unlocked.`, score >= 60 ? 'success' : 'warn');
    setActiveRound(2);
  };

  const runTests = () => {
    const results = challenge.tests.map((test) => {
      try {
        const runner = new Function('nums', `${code}\nreturn maxSubarray(nums);`) as unknown as (
          nums: number[],
        ) => number;
        const got = runner(test.input[0]);
        return { passed: got === test.expected[0], got: got as string | number };
      } catch (error) {
        return { passed: false, got: (error as Error).message };
      }
    });
    setTestLog(results);
    const passed = results.filter((result) => result.passed).length;
    notify(`${passed}/${results.length} hidden tests passed.`, passed === results.length ? 'success' : 'warn');
    return passed;
  };

  const submitCoding = () => {
    const results = testLog ?? null;
    if (!results) {
      notify('Run the tests before submitting the coding round.', 'warn');
      return;
    }
    const passed = results.filter((r) => r.passed).length;
    const score = Math.round((passed / challenge.tests.length) * 100);
    recordDriveRound('coding', score);
    setActiveRound(3);
    notify(`Coding round scored ${score}%. Interview unlocked.`, score >= 50 ? 'success' : 'warn');
  };

  const analyzeAnswer = (keywords: string[], answer: string) => {
    const text = answer.toLowerCase();
    if (!text.trim()) return 0;
    const hits = keywords.filter((keyword) => text.includes(keyword)).length;
    const words = answer.trim().split(/\s+/).length;
    const lengthBonus = Math.min(20, Math.floor(words / 4));
    return Math.min(100, Math.round((hits / keywords.length) * 78 + lengthBonus));
  };

  const submitInterview = () => {
    if (Object.keys(interviewAnswers).length < INTERVIEW_QUESTIONS.length) {
      notify('Answer all four interview prompts before finishing.', 'warn');
      return;
    }
    const scores: Record<string, number> = {};
    INTERVIEW_QUESTIONS.forEach((question) => {
      scores[question.id] = analyzeAnswer(question.keywords, interviewAnswers[question.id] ?? '');
    });
    setInterviewScores(scores);
    const average = Math.round(
      Object.values(scores).reduce((sum, value) => sum + value, 0) / INTERVIEW_QUESTIONS.length,
    );
    recordDriveRound('interview', average);
    setActiveRound(4);
    notify(`Interview analysed — ${average}% rubric match. Full report ready.`, 'success');
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 5 · Student"
        title="Mock drive arena"
        description={`${drive.company} · ${drive.role} · ${drive.ctc} · ${drive.tier}. Three gated rounds, all graded in the browser, with a report that feeds your readiness score.`}
        actions={
          <>
            <Pill tone="brand">{drive.ruleVersion} eligibility</Pill>
            <NeuButton size="sm" icon={ArrowRight} onClick={() => navigate('/student/learning')}>
              Close the gaps
            </NeuButton>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {ROUNDS.map((round) => {
          const score =
            round.id === 1 ? aptitudeScore : round.id === 2 ? codingScore : interviewScore;
          const done = score !== null;
          const active = activeRound === round.id;
          return (
            <motion.button
              key={round.id}
              type="button"
              variants={staggerContainer}
              onClick={() => setActiveRound(done || activeRound >= round.id ? round.id : activeRound)}
              className="rounded-2xl px-4 py-3 text-left"
              style={{
                backgroundColor: 'var(--surface)',
                boxShadow: active
                  ? 'inset 4px 4px 9px var(--shadow-dark), inset -4px -4px 9px var(--shadow-light)'
                  : 'var(--out-sm)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                  <round.icon size={13} style={{ color: active ? '#4F46E5' : 'var(--ink-soft)' }} />
                  Round {round.id} · {round.label}
                </span>
                {done ? (
                  <span className="flex items-center gap-1 text-[9px] font-bold" style={{ color: '#10B981' }}>
                    <CircleCheck size={11} /> {score}%
                  </span>
                ) : (
                  <span className="text-[9px] text-ink-soft">{active ? 'in progress' : 'locked'}</span>
                )}
              </div>
              <p className="mt-0.5 text-[9.5px] text-ink-soft">{round.detail}</p>
              <div className="mt-2">
                <MiniBar value={score ?? 0} color={done ? '#10B981' : '#8E8AA8'} height={6} />
              </div>
            </motion.button>
          );
        })}
      </div>

      {activeRound === 1 ? (
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-caps">Round 1 · aptitude</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">Quantitative + logical screening</h3>
              <p className="mt-0.5 text-[10.5px] text-ink-soft">
                Same blueprint as the FinEdge first round. 60% is the shortlist cut-off.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Pill tone={aptitudeScore !== null ? 'verified' : 'observed'}>
                {aptitudeScore !== null ? `Scored ${aptitudeScore}%` : 'Not attempted'}
              </Pill>
              <Pill tone="claimed">timer optional</Pill>
            </div>
          </div>

          <div className="mt-3 space-y-3">
            {APTITUDE_QUESTIONS.slice(0, 5).map((question, index) => (
              <div key={question.id} className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11.5px] font-semibold leading-snug text-ink">
                    {index + 1}. {question.prompt}
                  </p>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-bold uppercase" style={{ backgroundColor: 'var(--surface)', color: 'var(--ink-soft)' }}>
                    {question.topic}
                  </span>
                </div>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {question.options.map((option, optionIndex) => {
                    const chosen = answers[question.id] === optionIndex;
                    const revealed = aptitudeScore !== null;
                    const correct = revealed && optionIndex === question.answer;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))}
                        disabled={revealed}
                        className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[10px] transition-all disabled:cursor-default"
                        style={{
                          backgroundColor: correct ? '#10B981' : chosen ? '#4F46E5' : 'var(--surface)',
                          color: correct || chosen ? '#FFFFFF' : 'var(--ink)',
                          boxShadow: correct || chosen ? 'none' : 'var(--out-sm)',
                        }}
                      >
                        <span className="text-[9px] font-bold opacity-70">
                          {String.fromCharCode(65 + optionIndex)}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                </div>
                {aptitudeScore !== null ? (
                  <p className="mt-1.5 text-[9.5px] leading-snug text-ink-soft">
                    <span className="font-bold text-ink">Explanation:</span> {question.explanation}
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <NeuButton variant="primary" size="md" icon={Send} onClick={submitAptitude} disabled={aptitudeScore !== null}>
              {aptitudeScore !== null ? 'Submitted' : 'Submit aptitude'}
            </NeuButton>
            {aptitudeScore !== null ? (
              <NeuButton size="sm" icon={ArrowRight} onClick={() => setActiveRound(2)}>
                Go to coding round
              </NeuButton>
            ) : null}
            <span className="text-[10px] text-ink-soft">
              {Object.keys(answers).length}/5 answered
            </span>
          </div>
        </NeuCard>
      ) : null}

      {activeRound === 2 ? (
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-caps">Round 2 · coding sandbox</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">{challenge.title}</h3>
              <p className="mt-0.5 max-w-2xl text-[10.5px] leading-snug text-ink-soft">{challenge.prompt}</p>
            </div>
            <Pill tone="evidence">runs locally · no execution server</Pill>
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-[1.35fr_0.65fr]">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                  {challenge.signature}
                </span>
                <div className="flex gap-1.5">
                  <NeuButton size="xs" icon={Play} onClick={runTests}>
                    Run tests
                  </NeuButton>
                  <NeuButton size="xs" icon={Sparkles} onClick={() => setCode(challenge.solution)}>
                    Insert reference
                  </NeuButton>
                  <NeuButton size="xs" icon={RotateCcw} onClick={() => setCode(challenge.starter)}>
                    Reset
                  </NeuButton>
                </div>
              </div>
              <textarea
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setTestLog(null);
                }}
                spellCheck={false}
                rows={14}
                aria-label="Coding answer"
                className="w-full resize-y rounded-2xl p-3 font-mono text-[10.5px] leading-relaxed text-ink outline-none"
                style={{
                  backgroundColor: 'var(--surface-alt)',
                  boxShadow:
                    'inset 4px 4px 9px var(--shadow-dark), inset -4px -4px 9px var(--shadow-light)',
                  border: 'none',
                }}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {challenge.topics.map((topic) => (
                  <Pill key={topic} tone="brand">
                    {topic}
                  </Pill>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <Terminal size={12} style={{ color: '#4F46E5' }} />
                <p className="text-[10.5px] font-bold text-ink">Hidden test results</p>
              </div>
              <div className="mt-2 space-y-1.5">
                {testLog ? (
                  testLog.map((result, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2"
                      style={{ backgroundColor: 'var(--surface-alt)' }}
                    >
                      <span className="flex items-center gap-1.5 text-[10px] text-ink">
                        {result.passed ? (
                          <Check size={11} style={{ color: '#10B981' }} />
                        ) : (
                          <X size={11} style={{ color: '#EF4444' }} />
                        )}
                        Case {index + 1} · expected {challenge.tests[index].expected[0]}
                      </span>
                      <span
                        className="tabular text-[9.5px] font-bold"
                        style={{ color: result.passed ? '#10B981' : '#EF4444' }}
                      >
                        {String(result.got)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl px-2.5 py-2 text-[10px] text-ink-soft" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    Run the tests to execute your function against 4 hidden cases.
                  </p>
                )}
              </div>
              <div className="mt-3 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <p className="text-[9.5px] leading-relaxed text-ink-soft">
                  <span className="font-bold text-ink">Why a sandbox?</span> The same grader runs in
                  the T&P question bank. Code never leaves this tab.
                </p>
              </div>
              <NeuButton
                variant="success"
                size="md"
                full
                className="mt-3"
                icon={BadgeCheck}
                onClick={submitCoding}
                disabled={codingScore !== null}
              >
                {codingScore !== null ? `Submitted · ${codingScore}%` : 'Submit coding round'}
              </NeuButton>
            </div>
          </div>
        </NeuCard>
      ) : null}

      {activeRound === 3 ? (
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-caps">Round 3 · role interview</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">FinEdge backend · structured rubric</h3>
              <p className="mt-0.5 max-w-2xl text-[10.5px] leading-snug text-ink-soft">
                Answers are scored on a deterministic keyword-and-depth rubric — the prototype’s
                stand-in for an LLM interviewer.
              </p>
            </div>
            <Pill tone="observed">
              <Timer size={10} /> ~6 minutes
            </Pill>
          </div>

          <div className="mt-3 space-y-2.5">
            {INTERVIEW_QUESTIONS.map((question, index) => (
              <div key={question.id} className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <p className="text-[11.5px] font-semibold leading-snug text-ink">
                  {index + 1}. {question.prompt}
                </p>
                <p className="mt-0.5 text-[9px] italic text-ink-soft">Hint: {question.hint}</p>
                <textarea
                  value={interviewAnswers[question.id] ?? ''}
                  onChange={(event) =>
                    setInterviewAnswers((prev) => ({ ...prev, [question.id]: event.target.value }))
                  }
                  disabled={interviewScore !== null}
                  rows={2}
                  placeholder="Answer in 2–3 sentences…"
                  className="mt-2 w-full resize-y rounded-xl px-2.5 py-2 text-[10.5px] leading-relaxed text-ink outline-none"
                  style={{ backgroundColor: 'var(--surface)', boxShadow: 'inset 2px 2px 5px var(--shadow-dark), inset -2px -2px 5px var(--shadow-light)' }}
                />
                {interviewScore !== null ? (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1">
                      <MiniBar value={interviewScores[question.id] ?? 0} color="#10B981" height={6} />
                    </div>
                    <span className="tabular text-[9.5px] font-bold text-ink">
                      {interviewScores[question.id] ?? 0}%
                    </span>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <NeuButton variant="primary" size="md" icon={Send} onClick={submitInterview} disabled={interviewScore !== null}>
              {interviewScore !== null ? 'Interview analysed' : 'Finish interview'}
            </NeuButton>
            <span className="text-[10px] text-ink-soft">
              {Object.keys(interviewAnswers).length}/{INTERVIEW_QUESTIONS.length} answered
            </span>
          </div>
        </NeuCard>
      ) : null}

      {complete ? (
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-caps">Drive report · {drive.company}</p>
              <h3 className="mt-1 text-[16px] font-bold text-ink">
                {overall}% overall · {overall >= 75 ? 'strong hire signal' : overall >= 55 ? 'borderline, gaps closable' : 'needs another prep cycle'}
              </h3>
              <p className="mt-1 max-w-2xl text-[10.5px] leading-snug text-ink-soft">
                {student.name} · CGPA {student.cgpa} · live KT {student.liveKt} · dead KT {student.deadKt}.
                This report updates your readiness score and the T&P heatmap.
              </p>
            </div>
            <SkillStateBadge state={overall >= 75 ? 'Verified' : overall >= 50 ? 'Evidence-linked' : 'Observed'} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="h-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
                  <CartesianGrid stroke="var(--shadow-dark)" strokeDasharray="3 4" vertical={false} />
                  <XAxis dataKey="round" tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--shadow-dark)', borderRadius: 12, fontSize: 11 }}
                    cursor={{ fill: 'var(--surface-alt)' }}
                  />
                  <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                    {reportData.map((entry) => (
                      <Cell key={entry.round} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: '#10B981' }}>
                  Strongest round
                </p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-ink">
                  {strengths[0]?.round} · {strengths[0]?.score}%
                </p>
              </div>
              <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: '#EF4444' }}>
                  Weakest round
                </p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-ink">
                  {strengths[strengths.length - 1]?.round} · {strengths[strengths.length - 1]?.score}%
                </p>
              </div>
              <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                  Next best action
                </p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-ink">
                  {overall >= 75
                    ? 'Book the FinEdge super-dream slot — your Docker gap still needs a proof task.'
                    : 'Finish the Docker proof task and rerun round 2; that alone lifts the report ~11 points.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <NeuButton size="sm" variant="primary" iconRight={ArrowRight} onClick={() => navigate('/student/learning')}>
                  Open proof tasks
                </NeuButton>
                <NeuButton size="sm" icon={ArrowRight} onClick={() => navigate('/student/skills')}>
                  Skill graph
                </NeuButton>
              </div>
            </div>
          </div>
        </NeuCard>
      ) : (
        <NeuCard inset>
          <div className="flex items-center gap-2">
            <BadgeCheck size={14} style={{ color: '#8E8AA8' }} />
            <p className="text-[11px] font-bold text-ink">Full report locked</p>
          </div>
          <p className="mt-1 text-[10.5px] leading-snug text-ink-soft">
            Complete all three rounds to unlock the combined readiness report, strongest/weakest
            round analysis and the next best action.
          </p>
        </NeuCard>
      )}
    </motion.div>
  );
}

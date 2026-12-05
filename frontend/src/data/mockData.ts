import type {
  ApprovalItem,
  AptitudeQuestion,
  AuditBlock,
  ChannelId,
  CodingChallenge,
  DriveScheduleItem,
  Drive,
  EvidenceItem,
  FairnessDimension,
  FairnessReport,
  InterviewQuestion,
  KpiCard,
  KtRules,
  MiniTask,
  RuleVersion,
  ShcInput,
  ShcPreset,
  ShcResult,
  Skill,
  SkillState,
  StudentProfile,
  TalentCandidate,
  TargetCompany,
  Tenant,
  WorkshopRow,
} from '../types/sacchasathi';

/* ==========================================================================
   1. SACCHA HYBRID CONFIDENCE (SHC) — WORKING FORMULA ENGINE
   --------------------------------------------------------------------------
   c_k   = q_k · A_k · 2^(-Δ_t / h_s)
   P     = 1 − Π_ch [ 1 − min(cap_ch, 1 − Π_k (1 − c_k)) ]
   SHC   = [ 1 − (1 − P)(1 − T) ] · (1 − D)

   Deterministic, offline, browser-only. No backend required.
   ========================================================================== */

export const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

export const CHANNEL_META: Record<ChannelId, { label: string; defaultCap: number }> = {
  code: { label: 'Code / GitHub', defaultCap: 0.65 },
  tests: { label: 'Machine tests', defaultCap: 0.65 },
  certs: { label: 'Certificates', defaultCap: 0.25 },
  labs: { label: 'Lab / internship', defaultCap: 0.6 },
};

/** Novice → mastery mapping for the five-state lifecycle (70 is the W3C VC gate). */
export function stateFromShc(shc: number): SkillState {
  const pct = shc * 100;
  if (pct >= 70) return 'Verified';
  if (pct >= 40) return 'Evidence-linked';
  if (pct > 0) return 'Observed';
  return 'Claimed';
}

export const STATE_META: Record<
  SkillState,
  { color: string; description: string; short: string }
> = {
  Claimed: {
    color: '#8E8AA8',
    description: 'Self-asserted on the resume. No machine-checkable proof attached.',
    short: '0%',
  },
  Observed: {
    color: '#F59E0B',
    description: 'Weak signal only — certificate or unattributed artefact. Not trusted alone.',
    short: '1–39%',
  },
  'Evidence-linked': {
    color: '#3B82F6',
    description: 'Authored artefact linked and parsed, but viva or recency gate still open.',
    short: '40–69%',
  },
  Verified: {
    color: '#10B981',
    description: 'Evidence + mutation viva cleared. Signed as a W3C Verifiable Credential.',
    short: '≥ 70%',
  },
  Expired: {
    color: '#EF4444',
    description: 'Confidence fell below the gate after decay, or a recent check failed.',
    short: '< gate',
  },
};

export function computeShc(input: ShcInput): ShcResult {
  const grouped = new Map<ChannelId, EvidenceItem[]>();
  input.items.forEach((item) => {
    const list = grouped.get(item.channel) ?? [];
    list.push(item);
    grouped.set(item.channel, list);
  });

  const channels = Array.from(grouped.entries()).map(([channel, items]) => {
    // 1 − Π_k (1 − c_k) — independent evidence inside one channel
    let remaining = 1;
    items.forEach((item) => {
      const decay = Math.pow(2, -Math.max(0, item.deltaT) / Math.max(0.5, item.halfLife));
      const c = clamp01(item.q) * clamp01(item.a) * decay;
      remaining *= 1 - c;
    });
    const raw = clamp01(1 - remaining);
    const cap = Math.min(...items.map((i) => i.cap), CHANNEL_META[channel].defaultCap);
    return {
      channel,
      label: CHANNEL_META[channel].label,
      cap,
      raw,
      capped: Math.min(cap, raw),
    };
  });

  // P — probability at least one independent channel holds
  const p = clamp01(1 - channels.reduce((acc, ch) => acc * (1 - ch.capped), 1));
  const viva = clamp01(input.viva);
  const doubt = clamp01(input.doubt);

  // Evidence/viva fusion, then the doubt penalty
  const fused = 1 - (1 - p) * (1 - viva);
  const shc = clamp01(fused * (1 - doubt));

  return {
    shc,
    p,
    viva,
    doubt,
    channels,
    state: stateFromShc(shc),
  };
}

export type SkillSeed = Omit<Skill, 'shc' | 'state' | 'breakdown'>;

export function buildSkill(seed: SkillSeed): Skill {
  const breakdown = computeShc({ items: seed.evidence, viva: seed.viva, doubt: seed.doubt });
  return {
    ...seed,
    shc: Math.round(breakdown.shc * 100),
    state: breakdown.state,
    breakdown,
  };
}

export function applyViva(skill: Skill, viva: number): Skill {
  const breakdown = computeShc({ items: skill.evidence, viva, doubt: skill.doubt });
  return {
    ...skill,
    viva,
    shc: Math.round(breakdown.shc * 100),
    state: breakdown.state,
    breakdown,
    verifiedAt:
      breakdown.state === 'Verified'
        ? new Date().toISOString().slice(0, 10)
        : skill.verifiedAt,
  };
}

/* ----------------------------------------------------------- test presets --- */

const presetItem = (
  id: string,
  channel: ChannelId,
  label: string,
  q: number,
  a: number,
  cap: number,
): EvidenceItem => ({
  id,
  channel,
  label,
  detail: 'Simulated evidence for the SHC preset',
  q,
  a,
  deltaT: 0,
  halfLife: 12,
  cap,
  source: channel === 'certs' ? 'certificate' : channel === 'tests' ? 'machine-test' : 'github',
});

export const SHC_PRESETS: ShcPreset[] = [
  {
    id: 'faker',
    label: 'Resume Faker',
    blurb: '“Python, React, Docker, Kubernetes” — zero proof attached.',
    items: [],
    viva: 0,
    doubt: 0,
    expected: 0,
    expectedState: 'Claimed',
  },
  {
    id: 'copied',
    label: 'Copied Repo (No Viva)',
    blurb: 'Cloned template, authorship A_f = 0.15, viva v = 0.',
    items: [presetItem('p-copied', 'code', 'forks/fastapi-boilerplate', 1, 0.15, 0.65)],
    viva: 0,
    doubt: 0,
    expected: 15,
    expectedState: 'Observed',
  },
  {
    id: 'certs',
    label: '10 Certificates Spammer',
    blurb: 'Ten MOOCs on one skill — the certificate channel is capped at 0.25.',
    items: Array.from({ length: 5 }).map((_, i) =>
      presetItem(`p-cert-${i}`, 'certs', `MOOC certificate #${i + 1}`, 0.6, 0.9, 0.25),
    ),
    viva: 0,
    doubt: 0,
    expected: 25,
    expectedState: 'Observed',
  },
  {
    id: 'github',
    label: 'GitHub Only',
    blurb: 'One authored repo (0.50), no machine test, no mutation viva.',
    items: [presetItem('p-gh', 'code', 'github/rahul-ds/authored-api', 1, 0.5, 0.65)],
    viva: 0,
    doubt: 0,
    expected: 50,
    expectedState: 'Evidence-linked',
  },
  {
    id: 'full',
    label: 'Repo + Test + Viva',
    blurb: 'Authored repo 0.50 · machine test 0.60 · viva 0.60 · no doubt.',
    items: [
      presetItem('p-full-code', 'code', 'github/rahul-ds/authored-api', 1, 0.5, 0.65),
      presetItem('p-full-test', 'tests', 'FinEdge machine test · 18/20', 1, 0.6, 0.65),
    ],
    viva: 0.6,
    doubt: 0,
    expected: 92,
    expectedState: 'Verified',
  },
  {
    id: 'doubt',
    label: '+ Recent Failed Test',
    blurb: 'Same proof, but a regression test failed last week: D = 0.37.',
    items: [
      presetItem('p-d-code', 'code', 'github/rahul-ds/authored-api', 1, 0.5, 0.65),
      presetItem('p-d-test', 'tests', 'FinEdge machine test · 18/20', 1, 0.6, 0.65),
    ],
    viva: 0.6,
    doubt: 0.37,
    expected: 58,
    expectedState: 'Evidence-linked',
  },
];

/* ==========================================================================
   2. RESEARCH BENCHMARKS
   ========================================================================== */

export const INDIA_SKILLS_REPORT = [
  { cohort: 'Polytechnic graduates', employable: 32.92, gap: 67.08, note: 'Wheebox / ETS / CII 2026' },
  { cohort: 'All graduates', employable: 56.35, gap: 43.65, note: 'Weighted national sample' },
  { cohort: 'CS / IT graduates', employable: 79.0, gap: 21.0, note: 'Best-performing stream' },
];

export const RESEARCH_REFS = [
  {
    id: 'wheebox',
    title: 'India Skills Report 2026',
    source: 'Wheebox · ETS · CII',
    takeaway:
      'Only 32.92% of polytechnic graduates and 56.35% of all graduates are considered employable — the gap is a proof gap, not a talent gap.',
    metric: '56.35%',
  },
  {
    id: 'pan',
    title: 'AI-code detectors are not evidence',
    source: 'Pan et al., ICSE-SEET 2024',
    takeaway:
      'AI-code detectors show unacceptable false-positive rates on student code, so SacchaSathi applies a 0% AI-detector penalty. Authorship is established by Git commit-author attribution, AST diffing and a 2-minute mutation viva.',
    metric: '0% detector penalty',
  },
  {
    id: 'settles',
    title: 'Modelling skill forgetting',
    source: 'Settles & Meeder, ACL 2016',
    takeaway:
      'Half-life regression on 100M+ practice events: unused skills decay exponentially. Fast-moving tooling (GenAI, Docker) decays ~3× faster than durable fundamentals (DSA, SQL).',
    metric: 'h = 6m vs 18m',
  },
  {
    id: 'dpdp',
    title: 'DPDP Act 2023 & DPDP Rules 2025',
    source: 'MeitY, Government of India',
    takeaway:
      'Rule 10 requires verifiable parental consent for data principals under 18, plus behavioural-tracking and targeted-advertising restrictions. SacchaSathi locks tracking automatically on DOB < 18.',
    metric: 'Rule 10',
  },
  {
    id: 'vc',
    title: 'W3C Verifiable Credentials Data Model 2.0',
    source: 'W3C Recommendation',
    takeaway:
      'Skill claims are signed credentials with issuer, evidence, expiry and proof — portable across colleges and recruiters without a central broker.',
    metric: 'VC 2.0',
  },
  {
    id: 'esco',
    title: 'ESCO taxonomy mapping',
    source: 'European Commission',
    takeaway:
      'Every verified skill maps to an ESCO URI so recruiters can compare a DJSCE transcript with a Pune or Berlin applicant on the same axis.',
    metric: 'ESCO URI',
  },
];

export const COHORT_SKILL_STATES: {
  state: SkillState;
  count: number;
  pct: number;
  color: string;
}[] = [
  { state: 'Claimed', count: 76, pct: 38, color: '#8E8AA8' },
  { state: 'Observed', count: 44, pct: 22, color: '#F59E0B' },
  { state: 'Evidence-linked', count: 36, pct: 18, color: '#3B82F6' },
  { state: 'Verified', count: 34, pct: 17, color: '#10B981' },
  { state: 'Expired', count: 10, pct: 5, color: '#EF4444' },
];

export const DECAY_MONTHS = [0, 3, 6, 9, 12, 15, 18, 21, 24];

export const DECAY_CURVES = [
  {
    id: 'fast',
    label: 'GenAI / Docker · h = 6 months',
    color: '#F59E0B',
    halfLife: 6,
    values: [100, 70.7, 50.0, 35.4, 25.0, 17.7, 12.5, 8.8, 6.2],
  },
  {
    id: 'stable',
    label: 'DSA / SQL · h = 18 months',
    color: '#10B981',
    halfLife: 18,
    values: [100, 89.1, 79.4, 70.7, 63.0, 56.1, 50.0, 44.5, 39.7],
  },
];

export const DECAY_CHART_DATA = DECAY_MONTHS.map((month, i) => ({
  month: `M${month}`,
  'GenAI / Docker': DECAY_CURVES[0].values[i],
  'DSA / SQL': DECAY_CURVES[1].values[i],
  gate: 70,
}));

/* ==========================================================================
   3. TENANTS, STUDENTS & SKILL GRAPH
   ========================================================================== */

export const TENANTS: Tenant[] = [
  {
    id: 'dj',
    university: 'University of Mumbai',
    college: 'Dwarkadas J. Sanghvi College of Engineering (DJSCE)',
    code: 'DJSCE-0221',
    depts: ['AI & Data Science', 'Computer Engineering', 'Information Technology', 'Electronics & Telecom'],
    students: 842,
    placementRate: 75,
  },
  {
    id: 'vpp',
    university: 'University of Mumbai',
    college: 'VPPCOE & VA',
    code: 'VPP-0108',
    depts: ['Computer Engineering', 'Information Technology'],
    students: 611,
    placementRate: 58,
    isolated: true,
  },
];

export const PRIMARY_STUDENT: StudentProfile = {
  id: 'stu-rahul',
  name: 'Rahul Deshmukh',
  initials: 'RD',
  age: 20,
  dob: '2006-07-19',
  branch: 'AI & Data Science',
  year: '3rd Year · Sem VI',
  cgpa: 8.42,
  liveKt: 0,
  deadKt: 1,
  offer: null,
  email: 'rahul.deshmukh@djsce.edu.in',
  rollNo: 'DJ22AIDS041',
  collegeId: 'dj',
  deptId: 'AI & Data Science',
  readiness: 74,
  verifiedCoverage: 70,
};

export const UNDER18_STUDENT: StudentProfile = {
  id: 'stu-aarav',
  name: 'Aarav Kulkarni',
  initials: 'AK',
  age: 17,
  dob: '2009-05-14',
  branch: 'Computer Engineering',
  year: '1st Year · Sem II',
  cgpa: 8.91,
  liveKt: 0,
  deadKt: 0,
  offer: null,
  email: 'aarav.kulkarni@djsce.edu.in',
  rollNo: 'DJ25COMP118',
  collegeId: 'dj',
  deptId: 'Computer Engineering',
  readiness: 41,
  verifiedCoverage: 22,
};

export const SKILLS_INITIAL: Skill[] = [
  buildSkill({
    id: 'python',
    name: 'Python',
    category: 'Programming',
    esco: 'http://data.europa.eu/esco/skill/python',
    halfLife: 24,
    lastUsedMonths: 2,
    demand: 96,
    delta30d: 4,
    viva: 0.6,
    doubt: 0.02,
    verifiedAt: '2026-11-21',
    expiresInMonths: 22,
    note: 'GitHub 84% commit authorship + FinEdge machine test + 2-min mutation viva.',
    evidence: [
      {
        id: 'ev-py-1',
        channel: 'code',
        label: 'github/rahul-ds/placement-api',
        detail: '84% commit authorship · 1,284 LOC authored · AST clean',
        q: 0.95,
        a: 0.84,
        deltaT: 2,
        halfLife: 24,
        cap: 0.65,
        source: 'github',
      },
      {
        id: 'ev-py-2',
        channel: 'tests',
        label: 'Machine test · FinEdge screening',
        detail: '18/20 test cases · 92nd percentile',
        q: 0.6,
        a: 1,
        deltaT: 1,
        halfLife: 24,
        cap: 0.65,
        source: 'machine-test',
      },
    ],
  }),
  buildSkill({
    id: 'sql',
    name: 'SQL',
    category: 'Data',
    esco: 'http://data.europa.eu/esco/skill/sql',
    halfLife: 18,
    lastUsedMonths: 6,
    demand: 91,
    delta30d: -3,
    viva: 0.38,
    doubt: 0,
    verifiedAt: '2026-10-30',
    expiresInMonths: 12,
    note: 'Window-function assessment + warehouse lab. Half-life 18 months.',
    evidence: [
      {
        id: 'ev-sql-1',
        channel: 'code',
        label: 'github/rahul-ds/dw-queries',
        detail: '63% commit authorship · 42 analytical queries',
        q: 0.9,
        a: 0.63,
        deltaT: 6,
        halfLife: 18,
        cap: 0.65,
        source: 'github',
      },
      {
        id: 'ev-sql-2',
        channel: 'tests',
        label: 'Cohort retention assessment',
        detail: '36/40 · window functions & CTEs',
        q: 0.5,
        a: 0.9,
        deltaT: 6,
        halfLife: 18,
        cap: 0.65,
        source: 'machine-test',
      },
    ],
  }),
  buildSkill({
    id: 'react',
    name: 'React',
    category: 'Frontend',
    esco: 'http://data.europa.eu/esco/skill/react',
    halfLife: 12,
    lastUsedMonths: 2,
    demand: 88,
    delta30d: 6,
    viva: 0,
    doubt: 0,
    verifiedAt: '2026-11-02',
    note: 'Authored repo parsed at 62% authorship. A 2-min mutation viva lifts 50% → 82%.',
    evidence: [
      {
        id: 'ev-react-1',
        channel: 'code',
        label: 'github/rahul-ds/shortlist-ui',
        detail: '62% authorship · 9 components · Storybook linked',
        q: 0.9,
        a: 0.62,
        deltaT: 2,
        halfLife: 12,
        cap: 0.65,
        source: 'github',
      },
    ],
  }),
  buildSkill({
    id: 'docker',
    name: 'Docker',
    category: 'DevOps',
    esco: 'http://data.europa.eu/esco/skill/docker',
    halfLife: 6,
    lastUsedMonths: 2,
    demand: 94,
    delta30d: -5,
    viva: 0,
    doubt: 0,
    note: 'Certificate only — no container artefact. Top JD gap across 3 drives.',
    gap: true,
    evidence: [
      {
        id: 'ev-docker-1',
        channel: 'certs',
        label: 'Docker Essentials · Coursera',
        detail: 'Certificate hash verified · no artefact submitted',
        q: 1,
        a: 0.6,
        deltaT: 2,
        halfLife: 6,
        cap: 0.25,
        source: 'certificate',
      },
    ],
  }),
  buildSkill({
    id: 'fastapi',
    name: 'FastAPI',
    category: 'Backend',
    esco: 'http://data.europa.eu/esco/skill/fastapi',
    halfLife: 6,
    lastUsedMonths: 1,
    demand: 90,
    delta30d: 2,
    viva: 0,
    doubt: 0,
    gap: true,
    note: 'Forked repo, 15% authorship. Complete the mutation viva on Screen 4 to reach 88%.',
    evidence: [
      {
        id: 'ev-fastapi-1',
        channel: 'code',
        label: 'github/rahul-ds/placement-api (fork)',
        detail: '2 of 14 commits authored · upstream template detected',
        q: 1,
        a: 0.15,
        deltaT: 0,
        halfLife: 6,
        cap: 0.65,
        source: 'github',
      },
    ],
  }),
  buildSkill({
    id: 'system-design',
    name: 'System Design',
    category: 'Architecture',
    halfLife: 18,
    lastUsedMonths: 0,
    demand: 82,
    delta30d: 0,
    viva: 0,
    doubt: 0,
    note: 'Claimed on resume only. Complete the FinEdge rate-limiter task to open evidence.',
    evidence: [],
  }),
];

/* ==========================================================================
   4. EVIDENCE, COMMITS, VIVA
   ========================================================================== */

export const GITHUB_COMMITS = [
  { sha: 'a41f9c2', msg: 'feat: add rate-limit middleware', author: 'rahul.deshmukh', email: 'rahul.deshmukh@djsce.edu.in', date: '2026-11-18', authored: true, ast: 'clean' },
  { sha: 'e93ac07', msg: 'chore: bump fastapi boilerplate', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-16', authored: false, ast: 'upstream' },
  { sha: '2d9a4b8', msg: 'fix: pydantic model serialisation', author: 'rahul.deshmukh', email: 'rahul.deshmukh@djsce.edu.in', date: '2026-11-14', authored: true, ast: 'clean' },
  { sha: 'c1770ff', msg: 'feat: initial project scaffold', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '55c0e13', msg: 'docs: openapi description', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '31e5b90', msg: 'chore: docker compose from template', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '7be02d1', msg: 'chore: add pre-commit config', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '9ab771d', msg: 'refactor: split routers (upstream)', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '0f7c2aa', msg: 'ci: add github actions', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: 'cd41b83', msg: 'docs: contribution guide', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '6a09ef1', msg: 'chore: pin dependency lockfile', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '1b8d770', msg: 'test: template smoke tests', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: 'f20c4d9', msg: 'style: ruff formatting', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
  { sha: '7d3e105', msg: 'chore: licence header', author: 'template-bot', email: 'bot@fastapi-templates.dev', date: '2026-11-12', authored: false, ast: 'upstream' },
];

export const REACT_VIVA_QUESTIONS = [
  {
    id: 'rv-1',
    prompt:
      'Your shortlist row updates optimistically. The PATCH fails with 409. Mutate the hook so the UI rolls back and the recruiter sees why.',
    hint: 'onMutate snapshot → onError restore → onSettled invalidate.',
    options: [
      'Keep the optimistic row and ignore the 409',
      'Snapshot the previous cache in onMutate, restore it in onError, invalidate in onSettled',
      'Reload the whole page on every failure',
    ],
    answer: 1,
    explanation:
      'Optimistic UI needs a rollback path: snapshot in onMutate, restore in onError, and always invalidate in onSettled so the server wins.',
  },
  {
    id: 'rv-2',
    prompt:
      'A screen reader announces nothing when the optimistic update fails. What is the minimum correct fix?',
    hint: 'aria-live region vs alert role.',
    options: [
      'Add role="alert" or an aria-live="polite" region with the failure message',
      'Change the button colour to crimson',
      'Add a title attribute to the table',
    ],
    answer: 0,
    explanation:
      'Visual colour alone is not an accessible signal. A live region or alert role announces the failure to assistive technology.',
  },
  {
    id: 'rv-3',
    prompt:
      'The shortlist table re-renders 400 rows on every keystroke in the filter box. What do you change first?',
    hint: 'Measure before memoising.',
    options: [
      'Memoise the row component and debounce the filter state',
      'Move the table into a Web Worker',
      'Disable the filter input',
    ],
    answer: 0,
    explanation:
      'Debouncing the filter and memoising rows removes the wasted renders without changing behaviour.',
  },
];

export const VIVA_QUESTIONS = [
  {
    id: 'vq-1',
    prompt:
      'Your `create_application()` dependency currently returns a new SQLAlchemy session per request. Mutate it so the session is closed even when the handler raises.',
    hint: 'Think generator dependencies + try/finally in FastAPI.',
    options: [
      'Wrap `yield session` in try/finally and close the session in the finally block',
      'Add `@lru_cache` to the dependency so the session is reused forever',
      'Return the session from a module-level global and never close it',
    ],
    answer: 0,
    explanation:
      'FastAPI resolves generator dependencies: code after `yield` runs on teardown, so try/finally guarantees close() on exceptions.',
  },
  {
    id: 'vq-2',
    prompt:
      'A recruiter reports duplicate shortlist rows when the same student is shortlisted twice. Where do you enforce idempotency?',
    hint: 'Database constraint vs application check.',
    options: [
      'Only hide duplicates in the React table',
      'A unique composite constraint on (drive_id, student_id) plus an upsert',
      'Delete all rows and re-insert the whole shortlist each time',
    ],
    answer: 1,
    explanation:
      'Concurrency-safe idempotency belongs in the database: a unique constraint on (drive_id, student_id) with ON CONFLICT DO NOTHING.',
  },
  {
    id: 'vq-3',
    prompt:
      'Your rate limiter uses an in-process dict. The API is now behind 3 replicas. What breaks and what is the minimal fix?',
    hint: 'Each replica has its own memory.',
    options: [
      'Nothing breaks — Python dicts are shared across processes',
      'Limits become per-replica; move the counter to Redis with an atomic INCR + TTL',
      'Increase the limit by 3× to compensate',
    ],
    answer: 1,
    explanation:
      'State is per-process. A shared atomic counter (Redis INCR with expiry) restores a global limit across replicas.',
  },
];

export const LAB_PROOFS = [
  {
    id: 'lab-1',
    title: 'DBMS Lab · Query optimisation',
    institution: 'DJSCE · Dept. of AI & DS',
    date: '2026-10-22',
    hash: 'b7c1…9f04',
    verdict: 'Signed by faculty, linked to SQL',
  },
  {
    id: 'lab-2',
    title: 'Cloud Computing Lab · Container build',
    institution: 'DJSCE · Dept. of AI & DS',
    date: '2026-11-04',
    hash: '13ae…0d77',
    verdict: 'Artefact missing Dockerfile — partial credit',
  },
  {
    id: 'lab-3',
    title: 'Docker Essentials · Coursera',
    institution: 'Coursera (issuer-verified)',
    date: '2026-11-09',
    hash: '5f20…a18c',
    verdict: 'Certificate channel capped at 0.25',
  },
];

/* ==========================================================================
   5. T&P ANALYTICS
   ========================================================================== */

export const KPI_CARDS: KpiCard[] = [
  { id: 'placement', label: 'Placement rate', value: '75%', baseline: '62% baseline', delta: '+13 pp', tone: 'verified', note: 'DJSCE 2026 batch, all branches' },
  { id: 'verified', label: 'Verified coverage', value: '70%', baseline: '28% baseline', delta: '+42 pp', tone: 'evidence', note: 'Students with ≥ 1 W3C VC skill' },
  { id: 'gap', label: 'Skill-gap closure', value: '60%', baseline: 'Workshop cohort', delta: '+60 pp', tone: 'brand', note: 'Weak → evidence-linked after 4 weeks' },
  { id: 'shortlist', label: 'Shortlist → offer', value: '1:4', baseline: '1:7 baseline', delta: '1.75×', tone: 'verified', note: 'Fewer, better-matched interviews' },
  { id: 'time', label: 'Time to shortlist', value: '< 1 min', baseline: '~3 days', delta: '4,300×', tone: 'evidence', note: 'Evidence-gated search vs manual screening' },
  { id: 'score', label: 'Recruiter score', value: '78/100', baseline: '55/100', delta: '+23', tone: 'observed', note: 'Post-drive satisfaction survey, n = 41' },
];

export const WORKSHOP_IMPACT: WorkshopRow[] = [
  { skill: 'SQL', before: 60, after: 25, deltaPp: -35, dropPct: 58 },
  { skill: 'Docker', before: 90, after: 55, deltaPp: -35, dropPct: 39 },
  { skill: 'DSA', before: 45, after: 20, deltaPp: -25, dropPct: 56 },
  { skill: 'GenAI', before: 80, after: 50, deltaPp: -30, dropPct: 38 },
];

export const WORKSHOP_CHART_DATA = WORKSHOP_IMPACT.map((row) => ({
  skill: row.skill,
  'Before workshop': row.before,
  'After workshop': row.after,
}));

export const HEATMAP_SKILLS: string[] = ['SQL', 'DSA', 'Docker', 'GenAI', 'System Design', 'Cloud'];

export const BRANCH_HEATMAP: {
  branch: string;
  cohort: number;
  values: Record<string, number>;
}[] = [
  { branch: 'AI & DS', cohort: 168, values: { SQL: 22, DSA: 18, Docker: 62, GenAI: 41, 'System Design': 58, Cloud: 55 } },
  { branch: 'COMP', cohort: 241, values: { SQL: 28, DSA: 25, Docker: 71, GenAI: 48, 'System Design': 61, Cloud: 52 } },
  { branch: 'IT', cohort: 198, values: { SQL: 31, DSA: 29, Docker: 68, GenAI: 52, 'System Design': 64, Cloud: 58 } },
  { branch: 'EXTC', cohort: 142, values: { SQL: 54, DSA: 61, Docker: 88, GenAI: 74, 'System Design': 81, Cloud: 72 } },
  { branch: 'MECH', cohort: 93, values: { SQL: 66, DSA: 72, Docker: 92, GenAI: 86, 'System Design': 88, Cloud: 79 } },
];

export const JD_GAP_ALERTS = [
  {
    id: 'jd-1',
    company: 'FinEdge Systems',
    role: 'Backend Engineer',
    skills: ['Docker', 'System Design'],
    affectedPct: 68,
    applicants: 212,
    closes: '6 days',
    severity: 'High' as const,
  },
  {
    id: 'jd-2',
    company: 'CloudScale India',
    role: 'Data Engineer',
    skills: ['SQL', 'Python'],
    affectedPct: 41,
    applicants: 164,
    closes: '9 days',
    severity: 'Medium' as const,
  },
  {
    id: 'jd-3',
    company: 'NexaData AI',
    role: 'ML Engineer',
    skills: ['GenAI', 'Python'],
    affectedPct: 57,
    applicants: 128,
    closes: '12 days',
    severity: 'High' as const,
  },
  {
    id: 'jd-4',
    company: 'BharatPay Tech',
    role: 'Full-stack Engineer',
    skills: ['React', 'SQL'],
    affectedPct: 33,
    applicants: 189,
    closes: '15 days',
    severity: 'Low' as const,
  },
];

export const AT_RISK_FORECAST = [
  { month: 'Jan', atRisk: 58, mitigated: 44 },
  { month: 'Feb', atRisk: 63, mitigated: 49 },
  { month: 'Mar', atRisk: 71, mitigated: 52 },
  { month: 'Apr', atRisk: 76, mitigated: 55 },
  { month: 'May', atRisk: 82, mitigated: 58 },
  { month: 'Jun', atRisk: 88, mitigated: 61 },
];

export const COHORT_STATE_CHART = COHORT_SKILL_STATES.map((row) => ({
  state: row.state,
  students: row.count,
}));

/* ==========================================================================
   6. DRIVES, RULES, FAIRNESS
   ========================================================================== */

export const DRIVES: Drive[] = [
  {
    id: 'drive-finedge',
    company: 'FinEdge Systems',
    role: 'Backend Engineer',
    ctc: '₹14.5 LPA',
    tier: 'Super-Dream',
    date: '14 Jan 2027',
    isoDate: '2027-01-14',
    slot: '09:30 IST',
    venue: 'Seminar Hall A',
    ruleVersion: 'v1.4',
    status: 'Open',
    eligible: 96,
    applicants: 212,
    location: 'Mumbai · Hybrid',
    rounds: ['Aptitude', 'Coding', 'System design', 'HR'],
    minCgpa: 8.0,
    requiresSkill: { skill: 'Docker', minShc: 60 },
    bond: 'None',
  },
  {
    id: 'drive-cloudscale',
    company: 'CloudScale India',
    role: 'Data Engineer',
    ctc: '₹8.5 LPA',
    tier: 'Dream',
    date: '14 Jan 2027',
    isoDate: '2027-01-14',
    slot: '11:00 IST',
    venue: 'Seminar Hall A',
    ruleVersion: 'v1.4',
    status: 'Clash',
    eligible: 184,
    applicants: 164,
    location: 'Pune · On-site',
    rounds: ['Aptitude', 'SQL screen', 'Coding', 'HR'],
    minCgpa: 7.5,
    requiresSkill: { skill: 'SQL', minShc: 65 },
    bond: '12 months',
  },
  {
    id: 'drive-bharatpay',
    company: 'BharatPay Tech',
    role: 'Full-stack Engineer',
    ctc: '₹6.0 LPA',
    tier: 'Regular',
    date: '19 Jan 2027',
    isoDate: '2027-01-19',
    slot: '10:00 IST',
    venue: 'Auditorium',
    ruleVersion: 'v1.4',
    status: 'Open',
    eligible: 306,
    applicants: 189,
    location: 'Bengaluru · Hybrid',
    rounds: ['Aptitude', 'Coding', 'Technical', 'HR'],
    minCgpa: 6.5,
    requiresSkill: { skill: 'React', minShc: 50 },
    bond: '18 months',
  },
  {
    id: 'drive-nexadata',
    company: 'NexaData AI',
    role: 'ML Engineer',
    ctc: '₹11.0 LPA',
    tier: 'Dream',
    date: '3 Feb 2027',
    isoDate: '2027-02-03',
    slot: '14:00 IST',
    venue: 'Innovation Lab',
    ruleVersion: 'v1.4',
    status: 'Open',
    eligible: 142,
    applicants: 128,
    location: 'Hyderabad · On-site',
    rounds: ['Aptitude', 'ML case study', 'Coding', 'HR'],
    minCgpa: 7.8,
    requiresSkill: { skill: 'GenAI', minShc: 60 },
    bond: 'None',
  },
];

export const DEFAULT_RULES: KtRules = {
  cgpaMin: 7.5,
  liveKtMax: 0,
  deadKtMax: 1,
  offerLock: 1,
  version: 'v1.4',
  effectiveFrom: '2026-11-18',
  publishedBy: 'Dr. Anjali Mehta · T&P Officer',
};

export const RULE_VERSIONS: RuleVersion[] = [
  { version: 'v1.4', effectiveFrom: '2026-11-18', publishedBy: 'Dr. Anjali Mehta', cgpaMin: 7.5, liveKtMax: 0, deadKtMax: 1, offerLock: 1, note: 'Tier review triggered — 4/5ths ratio 0.78 on college tier.' },
  { version: 'v1.3', effectiveFrom: '2026-09-02', publishedBy: 'Dr. Anjali Mehta', cgpaMin: 8.0, liveKtMax: 0, deadKtMax: 1, offerLock: 1, note: 'Super-dream threshold raised to 8.0 CGPA.' },
  { version: 'v1.2', effectiveFrom: '2026-06-14', publishedBy: 'Prof. S. Rane', cgpaMin: 7.5, liveKtMax: 1, deadKtMax: 2, offerLock: 0, note: 'Post-exam backlog relaxation window.' },
  { version: 'v1.1', effectiveFrom: '2026-01-08', publishedBy: 'Prof. S. Rane', cgpaMin: 7.0, liveKtMax: 1, deadKtMax: 2, offerLock: 0, note: 'First published policy of the 2026-27 cycle.' },
];

/**
 * Every dimension is a real cohort slice (DJSCE, n = 552) with a documented
 * sensitivity model. At v1.4 defaults these reproduce the audit numbers used in
 * the pitch deck — gender 0.93, category 0.86, branch 0.91, college tier 0.78.
 */
export const FAIRNESS_DIMENSIONS: FairnessDimension[] = [
  {
    id: 'gender',
    label: 'Gender',
    note: 'Female / male selection-rate ratio',
    groups: [
      { id: 'male', label: 'Male', pool: 50, baseSelected: 25, sens: { cgpa: 0.02, liveKt: 0.02, deadKt: 0.02, offer: 0.02 } },
      { id: 'female', label: 'Female', pool: 45, baseSelected: 21, sens: { cgpa: 0.05, liveKt: 0.05, deadKt: 0.04, offer: 0.03 } },
    ],
  },
  {
    id: 'category',
    label: 'Category',
    note: 'Reservation-roster groups, min / max',
    groups: [
      { id: 'gen', label: 'General', pool: 50, baseSelected: 30, sens: { cgpa: 0.01, liveKt: 0.01, deadKt: 0.01, offer: 0.01 } },
      { id: 'obc', label: 'OBC', pool: 50, baseSelected: 30, sens: { cgpa: 0.04, liveKt: 0.03, deadKt: 0.03, offer: 0.02 } },
      { id: 'scst', label: 'SC / ST', pool: 60, baseSelected: 31, sens: { cgpa: 0.07, liveKt: 0.05, deadKt: 0.05, offer: 0.03 } },
    ],
  },
  {
    id: 'branch',
    label: 'Branch',
    note: 'AI&DS / COMP / IT selection rates',
    groups: [
      { id: 'aids', label: 'AI & DS', pool: 40, baseSelected: 22, sens: { cgpa: 0.03, liveKt: 0.02, deadKt: 0.02, offer: 0.02 } },
      { id: 'comp', label: 'COMP', pool: 40, baseSelected: 21, sens: { cgpa: 0.02, liveKt: 0.03, deadKt: 0.02, offer: 0.02 } },
      { id: 'it', label: 'IT', pool: 40, baseSelected: 20, sens: { cgpa: 0.04, liveKt: 0.04, deadKt: 0.03, offer: 0.03 } },
    ],
  },
  {
    id: 'tier',
    label: 'College tier',
    note: 'Autonomous / affiliated / rural feeder',
    groups: [
      { id: 'tier1', label: 'Tier 1 · Autonomous', pool: 40, baseSelected: 20, sens: { cgpa: 0.02, liveKt: 0.01, deadKt: 0.01, offer: 0.01 } },
      { id: 'tier2', label: 'Tier 2 · Affiliated', pool: 100, baseSelected: 39, sens: { cgpa: 0.08, liveKt: 0.05, deadKt: 0.04, offer: 0.04 } },
      { id: 'tier3', label: 'Tier 3 · Rural feeder', pool: 60, baseSelected: 24, sens: { cgpa: 0.06, liveKt: 0.06, deadKt: 0.05, offer: 0.03 } },
    ],
  },
];

export function computeFairness(rules: KtRules): FairnessReport {
  const relaxCgpa = DEFAULT_RULES.cgpaMin - rules.cgpaMin;
  const relaxLive = rules.liveKtMax - DEFAULT_RULES.liveKtMax;
  const relaxDead = rules.deadKtMax - DEFAULT_RULES.deadKtMax;
  const relaxOffer = DEFAULT_RULES.offerLock - rules.offerLock;

  const dimensions = FAIRNESS_DIMENSIONS.map((dim) => {
    const groups = dim.groups.map((group) => {
      const gainPp =
        group.sens.cgpa * relaxCgpa +
        group.sens.liveKt * relaxLive +
        group.sens.deadKt * relaxDead +
        group.sens.offer * relaxOffer;
      const selected = Math.max(
        0,
        Math.min(group.pool, Math.round(group.baseSelected + group.pool * gainPp)),
      );
      return {
        id: group.id,
        label: group.label,
        pool: group.pool,
        selected,
        rate: group.pool === 0 ? 0 : selected / group.pool,
      };
    });
    const rates = groups.map((g) => g.rate);
    const ratio = Math.max(...rates) === 0 ? 0 : Math.min(...rates) / Math.max(...rates);
    return {
      id: dim.id,
      label: dim.label,
      note: dim.note,
      groups,
      ratio,
      pass: ratio >= 0.8,
    };
  });

  const baselineEligible = 400;
  const deltaEligible = Math.round(
    baselineEligible *
      (0.07 * (relaxCgpa / 0.5) + 0.03 * relaxLive + 0.02 * relaxDead + 0.05 * relaxOffer),
  );

  const worstRatio = Math.min(...dimensions.map((d) => d.ratio));

  return {
    dimensions,
    eligibleVerified: baselineEligible + deltaEligible,
    baselineEligible,
    deltaEligible,
    worstRatio,
    allPass: dimensions.every((d) => d.pass),
  };
}

/* ==========================================================================
   7. APPROVALS & SHA-256 AUDIT CHAIN
   ========================================================================== */

export const APPROVAL_QUEUE: ApprovalItem[] = [
  {
    id: 'ap-1',
    kind: 'Evidence',
    student: 'Ananya Iyer',
    skill: 'FastAPI',
    evidence: 'Mutation viva · 3/3 mutations solved in 96s',
    shcFrom: 15,
    shcTo: 88,
    submittedBy: 'Agent · Viva Orchestrator',
    age: '4 min ago',
    risk: 'Low',
    status: 'pending',
    note: 'Commit authorship 15% but viva dominates. Recommend approve with signed VC.',
    drive: 'FinEdge Systems',
  },
  {
    id: 'ap-2',
    kind: 'Evidence',
    student: 'Rohit Verma',
    skill: 'Docker',
    evidence: '3 stacked certificates · no container artefact',
    shcFrom: 25,
    shcTo: 41,
    submittedBy: 'Agent · Certificate Parser',
    age: '18 min ago',
    risk: 'Medium',
    status: 'pending',
    note: 'Certificate channel cap 0.25 reached; a Dockerfile lab artefact is still missing.',
  },
  {
    id: 'ap-3',
    kind: 'Evidence',
    student: 'Sneha Patil',
    skill: 'System Design',
    evidence: 'Capstone: multi-tenant placement ledger + load test',
    shcFrom: 0,
    shcTo: 64,
    submittedBy: 'Agent · Artefact Linker',
    age: '32 min ago',
    risk: 'Medium',
    status: 'pending',
    note: 'Faculty co-sign present. Needs a 2-min viva to cross the 70% VC gate.',
  },
  {
    id: 'ap-4',
    kind: 'Exemption',
    student: 'Kabir Shah',
    skill: 'Eligibility · Dead KT',
    evidence: 'Dead KT = 2, medical deferment certificate',
    shcFrom: 0,
    shcTo: 0,
    submittedBy: 'Student · Appeal #A-2291',
    age: '51 min ago',
    risk: 'High',
    status: 'pending',
    note: 'Appeal cites Rule v1.4 §4.2 (documented medical deferment). Requires officer sign-off.',
    drive: 'CloudScale India',
  },
  {
    id: 'ap-5',
    kind: 'Offer lock',
    student: 'Meera Nair',
    skill: 'Offer lock',
    evidence: 'Dream-tier upgrade request · current offer ₹6.0 LPA',
    shcFrom: 0,
    shcTo: 0,
    submittedBy: 'Student · Appeal #A-2304',
    age: '1 hr ago',
    risk: 'High',
    status: 'pending',
    note: 'Single-offer lock is active. Policy allows one dream-tier upgrade with officer approval.',
    drive: 'NexaData AI',
  },
  {
    id: 'ap-6',
    kind: 'Evidence',
    student: 'Aditya Rao',
    skill: 'GenAI',
    evidence: 'Hackathon winner · hallucination eval harness',
    shcFrom: 30,
    shcTo: 58,
    submittedBy: 'Agent · Hackathon Ingest',
    age: '2 hrs ago',
    risk: 'Low',
    status: 'pending',
    note: 'Judge-signed artefact, 74% authorship. Evidence-linked is the correct ceiling without viva.',
  },
];

/* ------------------------------------------------------ real SHA-256 (sync) --- */

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const rotr = (x: number, n: number): number => ((x >>> n) | (x << (32 - n))) >>> 0;

/** Dependency-free SHA-256. Used for the tamper-evident audit ledger. */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const buffer = new Uint8Array(paddedLength);
  buffer.set(bytes);
  buffer[bytes.length] = 0x80;
  const view = new DataView(buffer.buffer);
  const bitLength = bytes.length * 8;
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);

  let h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let t = 0; t < 16; t += 1) w[t] = view.getUint32(offset + t * 4, false);
    for (let t = 16; t < 64; t += 1) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h = [
      (h[0] + a) >>> 0,
      (h[1] + b) >>> 0,
      (h[2] + c) >>> 0,
      (h[3] + d) >>> 0,
      (h[4] + e) >>> 0,
      (h[5] + f) >>> 0,
      (h[6] + g) >>> 0,
      (h[7] + hh) >>> 0,
    ];
  }

  return h.map((x) => x.toString(16).padStart(8, '0')).join('');
}

export const AUDIT_SEED = [
  {
    timestamp: '2026-11-18T09:14:22Z',
    action: 'RULE_PUBLISH',
    actor: 'Dr. Anjali Mehta',
    tenant: 'DJSCE-0221',
    summary: 'Published eligibility rule v1.4 · CGPA ≥ 7.5 · Live KT = 0 · Dead KT ≤ 1',
    ruleVersion: 'v1.4',
  },
  {
    timestamp: '2026-11-21T11:02:41Z',
    action: 'EVIDENCE_VERIFY',
    actor: 'System · SHC Engine',
    tenant: 'DJSCE-0221',
    summary: 'Rahul Deshmukh · Python 92% · GitHub authorship 84% + machine test + viva',
    ruleVersion: 'v1.4',
  },
  {
    timestamp: '2026-11-24T15:38:09Z',
    action: 'OFFER_LOCK',
    actor: 'T&P Office',
    tenant: 'DJSCE-0221',
    summary: 'BharatPay Tech offer accepted · single-offer lock applied to 14 students',
    ruleVersion: 'v1.4',
  },
  {
    timestamp: '2026-11-27T10:11:55Z',
    action: 'VIVA_PASS',
    actor: 'Dr. Anjali Mehta',
    tenant: 'DJSCE-0221',
    summary: 'React 50% → 82% after mutation viva · credential 4f8a…c210',
    ruleVersion: 'v1.4',
  },
  {
    timestamp: '2026-12-01T12:44:18Z',
    action: 'SHORTLIST',
    actor: 'Recruiter · FinEdge Systems',
    tenant: 'DJSCE-0221',
    summary: 'FinEdge shortlist issued · 22 verified candidates · reason codes attached',
    ruleVersion: 'v1.4',
  },
  {
    timestamp: '2026-12-03T16:20:07Z',
    action: 'DPDP_CONSENT',
    actor: 'DPDP Consent Service',
    tenant: 'DJSCE-0221',
    summary: 'Parental consent token issued for Aarav Kulkarni (minor, Rule 10)',
    ruleVersion: 'v1.4',
  },
];

const AUDIT_NAMESPACE = 'SACCHASATHI-CHAIN-V1';

export function auditBlockHash(block: Omit<AuditBlock, 'currHash'>): string {
  return sha256Hex(
    [
      AUDIT_NAMESPACE,
      String(block.index),
      block.timestamp,
      block.action,
      block.actor,
      block.tenant,
      block.summary,
      block.ruleVersion,
      block.prevHash,
    ].join('|'),
  );
}

export function buildAuditChain(): AuditBlock[] {
  let prevHash = '0'.repeat(64);
  return AUDIT_SEED.map((seed, i) => {
    const draft = { index: i + 1, ...seed, prevHash };
    const currHash = auditBlockHash(draft);
    prevHash = currHash;
    return { ...draft, currHash };
  });
}

export interface ChainCheck {
  index: number;
  linkOk: boolean;
  hashOk: boolean;
  ok: boolean;
}

export function verifyAuditChain(blocks: AuditBlock[]): {
  ok: boolean;
  brokenAt: number | null;
  checks: ChainCheck[];
} {
  const checks: ChainCheck[] = blocks.map((block, i) => {
    const prev = i === 0 ? '0'.repeat(64) : blocks[i - 1].currHash;
    const linkOk = block.prevHash === prev;
    const hashOk = auditBlockHash({ ...block, prevHash: block.prevHash }) === block.currHash;
    return { index: block.index, linkOk, hashOk, ok: linkOk && hashOk };
  });
  const broken = checks.find((c) => !c.ok);
  return { ok: !broken, brokenAt: broken ? broken.index : null, checks };
}

/* ==========================================================================
   8. RECRUITER TALENT POOL
   ========================================================================== */

export const TALENT_POOL: TalentCandidate[] = [
  {
    id: 't-rahul',
    name: 'Rahul Deshmukh',
    initials: 'RD',
    branch: 'AI & Data Science',
    year: '3rd Year',
    cgpa: 8.42,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'Python', shc: 92, state: 'Verified' },
      { name: 'SQL', shc: 78, state: 'Verified' },
      { name: 'React', shc: 50, state: 'Evidence-linked' },
      { name: 'Docker', shc: 25, state: 'Observed' },
    ],
    coverage: 70,
    readiness: 74,
    location: 'Mumbai',
    availability: 'Immediate · Jan 2027',
    reasonCodes: [
      'Python 92% — 84% of commits authored by candidate + viva passed',
      'SQL 78% — faculty-signed warehouse lab, verified 32 days ago',
      'React 50% — authored repo, viva still open (no penalty applied)',
    ],
    stage: 'Interview',
    vcId: 'vc:dj:djsce:py:8a41c2',
  },
  {
    id: 't-ananya',
    name: 'Ananya Iyer',
    initials: 'AI',
    branch: 'Computer Engineering',
    year: '4th Year',
    cgpa: 9.12,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'FastAPI', shc: 88, state: 'Verified' },
      { name: 'Python', shc: 90, state: 'Verified' },
      { name: 'Docker', shc: 72, state: 'Verified' },
    ],
    coverage: 83,
    readiness: 88,
    location: 'Mumbai',
    availability: 'Immediate · Jan 2027',
    reasonCodes: [
      'FastAPI 88% — mutation viva 3/3 in 96s',
      'Docker 72% — Dockerfile artefact + compose lab verified',
      '2 offers declined — actively looking for backend roles',
    ],
    stage: 'Shortlisted',
    vcId: 'vc:dj:djsce:fa:1c09de',
  },
  {
    id: 't-rohit',
    name: 'Rohit Verma',
    initials: 'RV',
    branch: 'Information Technology',
    year: '4th Year',
    cgpa: 7.86,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'SQL', shc: 81, state: 'Verified' },
      { name: 'Python', shc: 74, state: 'Verified' },
      { name: 'Docker', shc: 41, state: 'Evidence-linked' },
    ],
    coverage: 61,
    readiness: 69,
    location: 'Navi Mumbai',
    availability: 'Feb 2027',
    reasonCodes: [
      'SQL 81% — 3 analytics assessments above 90th percentile',
      'Docker 41% — certificate-only ceiling; container artefact missing',
    ],
    stage: 'Applied',
    vcId: 'vc:dj:djsce:sql:77bb02',
  },
  {
    id: 't-sneha',
    name: 'Sneha Patil',
    initials: 'SP',
    branch: 'AI & Data Science',
    year: '4th Year',
    cgpa: 8.95,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'System Design', shc: 64, state: 'Evidence-linked' },
      { name: 'Python', shc: 86, state: 'Verified' },
      { name: 'SQL', shc: 73, state: 'Verified' },
    ],
    coverage: 76,
    readiness: 80,
    location: 'Thane',
    availability: 'Immediate · Jan 2027',
    reasonCodes: [
      'System Design 64% — capstone artefact linked, viva pending',
      'Python 86% — 91% authorship across 2 repos',
    ],
    stage: 'Interview',
    vcId: 'vc:dj:djsce:sd:90ef31',
  },
  {
    id: 't-kabir',
    name: 'Kabir Shah',
    initials: 'KS',
    branch: 'Computer Engineering',
    year: '4th Year',
    cgpa: 7.21,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'React', shc: 84, state: 'Verified' },
      { name: 'SQL', shc: 71, state: 'Verified' },
      { name: 'Docker', shc: 55, state: 'Evidence-linked' },
    ],
    coverage: 58,
    readiness: 66,
    location: 'Mumbai',
    availability: 'Mar 2027 (dead KT clearance)',
    reasonCodes: [
      'React 84% — 2 production repos + live viva',
      'Eligibility note — Dead KT = 2, exemption appeal pending',
    ],
    stage: 'Applied',
    vcId: 'vc:dj:djsce:re:2bd9f0',
  },
  {
    id: 't-meera',
    name: 'Meera Nair',
    initials: 'MN',
    branch: 'Information Technology',
    year: '4th Year',
    cgpa: 8.11,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'SQL', shc: 88, state: 'Verified' },
      { name: 'Python', shc: 80, state: 'Verified' },
      { name: 'System Design', shc: 70, state: 'Verified' },
    ],
    coverage: 79,
    readiness: 84,
    location: 'Mumbai',
    availability: 'Offer held · ₹6.0 LPA',
    reasonCodes: [
      'SQL 88% — 97th percentile cohort assessment',
      'System Design 70% — exact VC gate, night-shift load test evidence',
      'Offer lock active — dream-tier upgrade needs officer approval',
    ],
    stage: 'Offer',
    offer: 'BharatPay Tech · ₹6.0 LPA',
    vcId: 'vc:dj:djsce:sql:55a1c7',
  },
  {
    id: 't-aditya',
    name: 'Aditya Rao',
    initials: 'AR',
    branch: 'AI & Data Science',
    year: '3rd Year',
    cgpa: 8.66,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'Python', shc: 82, state: 'Verified' },
      { name: 'GenAI', shc: 58, state: 'Evidence-linked' },
    ],
    coverage: 47,
    readiness: 71,
    location: 'Mumbai',
    availability: 'Internship · Jun 2027',
    reasonCodes: [
      'GenAI 58% — judge-signed hackathon harness, viva pending',
      'Python 82% — 78% authorship + 2 machine tests',
    ],
    stage: 'Shortlisted',
    vcId: 'vc:dj:djsce:py:31cc88',
  },
  {
    id: 't-ishita',
    name: 'Ishita Joshi',
    initials: 'IJ',
    branch: 'Electronics & Telecom',
    year: '4th Year',
    cgpa: 9.31,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'Python', shc: 89, state: 'Verified' },
      { name: 'SQL', shc: 76, state: 'Verified' },
      { name: 'GenAI', shc: 71, state: 'Verified' },
    ],
    coverage: 81,
    readiness: 86,
    location: 'Mumbai',
    availability: 'Immediate · Jan 2027',
    reasonCodes: [
      'GenAI 71% — eval harness + viva cleared, VC signed 6 days ago',
      'Career switcher from EXTC — 2 ML internships verified',
    ],
    stage: 'Applied',
    vcId: 'vc:dj:djsce:gen:04ad19',
  },
  {
    id: 't-zaid',
    name: 'Zaid Ansari',
    initials: 'ZA',
    branch: 'Information Technology',
    year: '4th Year',
    cgpa: 7.42,
    collegeId: 'dj',
    college: 'DJSCE',
    verifiedSkills: [
      { name: 'React', shc: 76, state: 'Verified' },
      { name: 'FastAPI', shc: 62, state: 'Evidence-linked' },
    ],
    coverage: 52,
    readiness: 64,
    location: 'Bhiwandi',
    availability: 'Feb 2027',
    reasonCodes: [
      'React 76% — 88% authorship on 2 repos',
      'FastAPI 62% — fork authorship 41%, viva pending',
    ],
    stage: 'Applied',
    vcId: 'vc:dj:djsce:re:b033da',
  },
  {
    id: 't-nikhil',
    name: 'Nikhil Sawant',
    initials: 'NS',
    branch: 'Computer Engineering',
    year: '4th Year',
    cgpa: 8.02,
    collegeId: 'vpp',
    college: 'VPPCOE & VA',
    verifiedSkills: [{ name: 'Python', shc: 73, state: 'Verified' }],
    coverage: 38,
    readiness: 59,
    location: 'Mumbai',
    availability: 'Immediate · Jan 2027',
    reasonCodes: ['Cross-tenant record — visible only after an explicit data-sharing grant'],
    stage: 'Applied',
    vcId: 'vc:vpp:comp:py:71f0aa',
  },
];

/* ==========================================================================
   9. LEARNING PATHS
   ========================================================================== */

export const TARGET_COMPANIES: TargetCompany[] = [
  {
    id: 'tc-finedge',
    company: 'FinEdge Systems',
    role: 'Backend Engineer',
    ctc: '₹14.5 LPA',
    tier: 'Super-Dream',
    fit: 92,
    mustHave: ['Python', 'FastAPI', 'Docker', 'System Design'],
    gapSkill: 'Docker',
    opens: '14 Jan 2027',
    hires: 12,
  },
  {
    id: 'tc-cloudscale',
    company: 'CloudScale India',
    role: 'Data Engineer',
    ctc: '₹8.5 LPA',
    tier: 'Dream',
    fit: 87,
    mustHave: ['SQL', 'Python', 'Airflow'],
    gapSkill: 'System Design',
    opens: '14 Jan 2027',
    hires: 18,
  },
  {
    id: 'tc-bharatpay',
    company: 'BharatPay Tech',
    role: 'Full-stack Engineer',
    ctc: '₹6.0 LPA',
    tier: 'Regular',
    fit: 81,
    mustHave: ['React', 'SQL', 'FastAPI'],
    gapSkill: 'React',
    opens: '19 Jan 2027',
    hires: 24,
  },
  {
    id: 'tc-nexadata',
    company: 'NexaData AI',
    role: 'ML Engineer',
    ctc: '₹11.0 LPA',
    tier: 'Dream',
    fit: 64,
    mustHave: ['Python', 'GenAI', 'Docker'],
    gapSkill: 'Docker',
    opens: '3 Feb 2027',
    hires: 8,
  },
];

export const MINI_TASKS: MiniTask[] = [
  {
    id: 'task-docker',
    title: 'Containerise the placement API',
    skill: 'Docker',
    kind: 'Lab',
    minutes: 25,
    points: 40,
    blurb:
      'Write a multi-stage Dockerfile for the FastAPI service, add a healthcheck, and push the image digest. The agent builds it in a sandbox and links the artefact to your graph.',
    delta: 40,
    targetState: 'Evidence-linked',
    evidenceLabel: 'Dockerfile · multi-stage · image digest sha256:8f2c…',
  },
  {
    id: 'task-system',
    title: 'Design a rate limiter for FinEdge',
    skill: 'System Design',
    kind: 'Write-up',
    minutes: 30,
    points: 45,
    blurb:
      'Submit a 1-page design: token bucket per API key, Redis atomic counters, 429 semantics, and a fallback for replica loss. The rubric checks all four before linking evidence.',
    delta: 45,
    targetState: 'Evidence-linked',
    evidenceLabel: 'ADR-014 rate limiter · rubric 4/4 · reviewer agent signature',
  },
  {
    id: 'task-react',
    title: 'Add optimistic UI to the shortlist table',
    skill: 'React',
    kind: 'Repo',
    minutes: 20,
    points: 32,
    blurb:
      'Ship an optimistic mutation with rollback on error and an aria-live failure banner. Opens the viva gate so React can cross 82%.',
    delta: 32,
    targetState: 'Verified',
    evidenceLabel: 'PR #42 · 62% → 84% authorship · Playwright trace attached',
  },
  {
    id: 'task-sql',
    title: 'Window-function cohort query',
    skill: 'SQL',
    kind: 'Machine test',
    minutes: 15,
    points: 12,
    blurb:
      'Rank students by verified coverage per branch per month using ROW_NUMBER + a CTE. Auto-graded against 8 hidden cases.',
    delta: 12,
    targetState: 'Verified',
    evidenceLabel: 'Machine test 8/8 · 96th percentile · recency reset',
  },
];

/* ==========================================================================
   10. MOCK DRIVE CONTENT
   ========================================================================== */

export const APTITUDE_QUESTIONS: AptitudeQuestion[] = [
  {
    id: 'apt-1',
    prompt:
      'A T&P cell screens 240 students. 15% are shortlisted, and 1 in 4 shortlisted students clear the technical round. How many clear the technical round?',
    options: ['9', '12', '15', '24'],
    answer: 0,
    explanation: '240 × 0.15 = 36 shortlisted. 36 ÷ 4 = 9.',
    topic: 'Percentages',
  },
  {
    id: 'apt-2',
    prompt:
      'A placement drive starts at 09:30 and runs 3 rounds of 45 minutes with 10-minute breaks between rounds. When does the last round end?',
    options: ['11:55', '12:05', '12:15', '12:25'],
    answer: 1,
    explanation: '3 × 45 = 135 min + 2 × 10 = 20 min → 155 min = 2h 35m. 09:30 + 2:35 = 12:05.',
    topic: 'Time & work',
  },
  {
    id: 'apt-3',
    prompt:
      'Two dice are rolled. What is the probability that the sum is at least 10?',
    options: ['1/12', '1/9', '1/6', '5/36'],
    answer: 2,
    explanation: 'Favourable sums 10, 11, 12 → 3 + 2 + 1 = 6 outcomes out of 36 → 1/6.',
    topic: 'Probability',
  },
  {
    id: 'apt-4',
    prompt:
      'A skill assessment is attempted by 80% of a batch. Of those, 55% pass. If 176 students pass, what is the batch size?',
    options: ['320', '380', '400', '440'],
    answer: 2,
    explanation: '0.8 × 0.55 = 0.44 of the batch pass. 176 ÷ 0.44 = 400.',
    topic: 'Ratios',
  },
  {
    id: 'apt-5',
    prompt: 'Find the next term: 3, 7, 16, 35, 74, ?',
    options: ['148', '153', '157', '161'],
    answer: 1,
    explanation: 'Pattern ×2 + 1, +2, +3, +4, +5 → 74 × 2 + 5 = 153.',
    topic: 'Series',
  },
  {
    id: 'apt-6',
    prompt:
      'In a class of 60, 36 know Python, 28 know SQL and 12 know both. How many know neither?',
    options: ['6', '8', '10', '12'],
    answer: 1,
    explanation: '36 + 28 − 12 = 52 know at least one. 60 − 52 = 8.',
    topic: 'Sets',
  },
];

export const CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: 'code-kadane',
    title: 'Maximum subarray sum',
    prompt:
      'Given an integer array nums, return the sum of the contiguous subarray with the largest sum. A subarray must contain at least one element. Aim for O(n).',
    signature: 'maxSubarray(nums: number[]): number',
    starter: `function maxSubarray(nums) {
  // TODO: Kadane's algorithm
  let best = 0;
  for (const n of nums) {
    best += n;
  }
  return best;
}`,
    solution: `function maxSubarray(nums) {
  let best = nums[0];
  let current = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}`,
    tests: [
      { input: [[-2, 1, -3, 4, -1, 2, 1, -5, 4], 0], expected: [6] },
      { input: [[1], 0], expected: [1] },
      { input: [[-5, -2, -9], 0], expected: [-2] },
      { input: [[2, -1, 2, 3, 4, -5], 0], expected: [10] },
    ],
    topics: ['Arrays', 'Dynamic programming'],
  },
];

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'int-1',
    prompt:
      'Walk me through how you would design idempotent shortlist creation for a placement drive with 6,000 concurrent applicants.',
    hint: 'Unique constraints, upserts, retry-safe clients.',
    keywords: ['unique', 'constraint', 'upsert', 'idempot', 'transaction', 'retry', 'index'],
  },
  {
    id: 'int-2',
    prompt:
      'A recruiter says a student’s Python score dropped from 92% to 71% overnight. How does the SHC engine explain that, and what would you show them?',
    hint: 'Decay, doubt penalty, new failed test.',
    keywords: ['decay', 'half-life', 'doubt', 'evidence', 'recency', 'channel', 'viva'],
  },
  {
    id: 'int-3',
    prompt:
      'How do you keep a FastAPI service fast when a single dependency opens a database session per request?',
    hint: 'Pooling, generator dependencies, timeouts.',
    keywords: ['pool', 'session', 'dependency', 'timeout', 'async', 'close', 'connection'],
  },
  {
    id: 'int-4',
    prompt:
      'Tell me about a time your evidence was challenged. What did you change in how you prove your work?',
    hint: 'Own the gap, describe the artefact and the viva.',
    keywords: ['commit', 'authorship', 'viva', 'test', 'artefact', 'review', 'learn'],
  },
];

/* ==========================================================================
   11. T&P ORCHESTRATOR
   ========================================================================== */

export const SCHEDULE_ITEMS: DriveScheduleItem[] = [
  { id: 'sch-1', company: 'FinEdge Systems', date: '2027-01-14', start: '09:30', end: '13:00', venue: 'Seminar Hall A', owner: 'Dr. Anjali Mehta' },
  { id: 'sch-2', company: 'CloudScale India', date: '2027-01-14', start: '11:00', end: '16:00', venue: 'Seminar Hall A', owner: 'Prof. S. Rane' },
  { id: 'sch-3', company: 'BharatPay Tech', date: '2027-01-19', start: '10:00', end: '17:00', venue: 'Auditorium', owner: 'Dr. Anjali Mehta' },
  { id: 'sch-4', company: 'NexaData AI', date: '2027-02-03', start: '14:00', end: '18:30', venue: 'Innovation Lab', owner: 'Prof. K. Nair' },
];

export const BULK_MAIL_TEMPLATE = `FinEdge Systems | 14 Jan 2027 | 09:30 | Seminar Hall A
CloudScale India | 15 Jan 2027 | 11:00 | Seminar Hall B
BharatPay Tech | 19 Jan 2027 | 10:00 | Auditorium
NexaData AI | 03 Feb 2027 | 14:00 | Innovation Lab`;

export const QUESTION_BANK_SEED = [
  { id: 'qb-1', round: 'Aptitude', topic: 'Percentages', difficulty: 'Easy', prompt: 'A batch of 240 students… 15% shortlisted…', usage: 142 },
  { id: 'qb-2', round: 'Aptitude', topic: 'Probability', difficulty: 'Medium', prompt: 'Two dice rolled, sum ≥ 10…', usage: 118 },
  { id: 'qb-3', round: 'Coding', topic: 'Arrays', difficulty: 'Medium', prompt: 'Maximum subarray sum (Kadane)…', usage: 96 },
  { id: 'qb-4', round: 'Coding', topic: 'Hashing', difficulty: 'Easy', prompt: 'Two-sum variants with duplicate keys…', usage: 88 },
  { id: 'qb-5', round: 'Interview', topic: 'System Design', difficulty: 'Hard', prompt: 'Design idempotent shortlist creation…', usage: 64 },
  { id: 'qb-6', round: 'Interview', topic: 'Evidence', difficulty: 'Medium', prompt: 'Explain an SHC drop from 92% to 71%…', usage: 51 },
];

export const MAIL_STATS = {
  recipients: 212,
  eligible: 96,
  bounced: 3,
  senders: 'placements@djsce.edu.in',
};

/* ==========================================================================
   12. NAAC / NIRF
   ========================================================================== */

export const NAAC_METRICS = [
  { metric: '5.2.1 · Placement rate (UG)', value: '75.0%', target: '≥ 70%', status: 'Met', weight: 4 },
  { metric: '5.2.2 · Median salary (UG)', value: '₹8.5 LPA', target: '≥ ₹6.0 LPA', status: 'Met', weight: 3 },
  { metric: '5.1.1 · Students with verified skills', value: '70.0%', target: '≥ 50%', status: 'Met', weight: 3 },
  { metric: '5.1.3 · Skill-gap closure after interventions', value: '60.0%', target: '≥ 40%', status: 'Met', weight: 2 },
  { metric: '5.2.3 · Higher studies + entrepreneurship', value: '18.4%', target: '≥ 15%', status: 'Met', weight: 2 },
  { metric: '5.3.1 · Faculty development on AI tooling', value: '72.0%', target: '≥ 75%', status: 'Gap', weight: 1 },
  { metric: '7.1.4 · Data protection compliance (DPDP)', value: '100%', target: '100%', status: 'Met', weight: 3 },
];

export const NIRF_METRICS = [
  { metric: 'TLR · Teaching, Learning & Resources', value: '78.4', prev: '71.2' },
  { metric: 'RPC · Research & Professional Practice', value: '54.1', prev: '49.8' },
  { metric: 'GO · Graduation Outcomes', value: '82.6', prev: '68.9' },
  { metric: 'OI · Outreach & Inclusivity', value: '69.3', prev: '60.4' },
  { metric: 'PR · Perception', value: '58.0', prev: '52.1' },
];

export const NAAC_EVIDENCE_ROWS = [
  { id: 'naac-1', title: 'Verified placement register 2026-27', source: 'Audit ledger block #1–#6', hash: 'b91c…4e2a' },
  { id: 'naac-2', title: 'SHC methodology note (formula + weights)', source: 'Research appendix A', hash: '77d0…9c15' },
  { id: 'naac-3', title: 'Four-fifths fairness audit · v1.4', source: 'Fairness simulator report', hash: '0ae4…b3c8' },
  { id: 'naac-4', title: 'DPDP consent register (incl. minors)', source: 'Consent service export', hash: '5cd1…2f90' },
];

/* ==========================================================================
   13. DPDP CONSENT
   ========================================================================== */

export const CONSENT_PURPOSES = [
  {
    id: 'p1',
    title: 'Placement eligibility assessment',
    purpose: 'Evaluate CGPA, backlogs and verified skills against drive rules.',
    basis: 'Legitimate use · §7(i)',
    required: true,
  },
  {
    id: 'p2',
    title: 'Verified skill credential issuance',
    purpose: 'Sign W3C Verifiable Credentials for skills cleared by viva.',
    basis: 'Consent · §6(1)',
    required: true,
  },
  {
    id: 'p3',
    title: 'Recruiter discovery',
    purpose: 'Expose verified skills and match reason codes to partner recruiters.',
    basis: 'Consent · §6(1)',
    required: false,
  },
  {
    id: 'p4',
    title: 'Behavioural analytics & recommendations',
    purpose: 'Track practice behaviour to suggest learning tasks.',
    basis: 'Consent · §6(1) · locked for minors under Rule 10',
    required: false,
  },
];

export const CONSENT_ITEMS = [
  { id: 'c1', label: 'I understand SacchaSathi never sells my data and stores evidence hashes, not raw repositories.', required: true },
  { id: 'c2', label: 'I allow recruiters I apply to, to see my verified skill graph and reason codes.', required: false },
  { id: 'c3', label: 'I allow the T&P cell to include me in anonymised accreditation statistics.', required: false },
  { id: 'c4', label: 'I allow behavioural tracking to personalise my learning path.', required: false },
];

export const CONSENT_RECEIPT = {
  version: 'DPDP-Rules-2025 / Rule 10',
  noticeId: 'NTC-2026-DJSCE-0114',
  retention: '24 months after graduation, then anonymised',
  grievance: 'dpo@djsce.edu.in · 30-day SLA',
  fiduciary: 'DJSCE Placement Cell (Data Fiduciary)',
};

/* ==========================================================================
   14. SMALL FORMATTERS
   ========================================================================== */

export const pct = (n: number): string => `${Math.round(n)}%`;

export const shortHash = (hash: string, head = 10, tail = 6): string =>
  hash.length <= head + tail ? hash : `${hash.slice(0, head)}…${hash.slice(-tail)}`;

export const skillsToResume = (skills: Skill[]): Skill[] =>
  [...skills]
    .filter((s) => s.state === 'Verified' || s.state === 'Evidence-linked')
    .sort((a, b) => b.shc - a.shc);

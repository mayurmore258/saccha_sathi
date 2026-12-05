/**
 * SacchaSathi — shared domain model
 * Every interface used by the frontend prototype lives here so the future
 * FastAPI/Postgres service layer can map 1:1 onto these shapes.
 */

/* ----------------------------------------------------------------- core ---- */

export type SkillState = 'Claimed' | 'Observed' | 'Evidence-linked' | 'Verified' | 'Expired';

export type RoleId = 'student' | 'tpo' | 'recruiter' | 'dpdp';

export type ChannelId = 'code' | 'tests' | 'certs' | 'labs';

export type EvidenceSource =
  | 'github'
  | 'machine-test'
  | 'certificate'
  | 'lab'
  | 'internship'
  | 'hackathon';

/* --------------------------------------------------------------- SHC math --- */

export interface EvidenceItem {
  id: string;
  channel: ChannelId;
  label: string;
  detail: string;
  /** q_k — quality of the artefact (0..1) */
  q: number;
  /** A_k — authorship / authenticity confidence (0..1) */
  a: number;
  /** delta_t — months since the evidence was produced */
  deltaT: number;
  /** h_s — adaptive half-life in months for this skill family */
  halfLife: number;
  /** cap_ch — maximum contribution of this channel */
  cap: number;
  source: EvidenceSource;
}

export interface ShcInput {
  items: EvidenceItem[];
  /** T — mutation viva performance (0..1) */
  viva: number;
  /** D — doubt penalty from a recent failed check (0..1) */
  doubt: number;
}

export interface ShcChannelBreakdown {
  channel: ChannelId;
  label: string;
  cap: number;
  raw: number;
  capped: number;
}

export interface ShcResult {
  /** 0..1 */
  shc: number;
  /** P — independent evidence probability */
  p: number;
  viva: number;
  doubt: number;
  channels: ShcChannelBreakdown[];
  state: SkillState;
}

export interface Skill {
  id: string;
  name: string;
  category: 'Programming' | 'Data' | 'Frontend' | 'DevOps' | 'Backend' | 'Architecture';
  state: SkillState;
  shc: number;
  esco?: string;
  halfLife: number;
  lastUsedMonths: number;
  /** live demand index 0..100 derived from JD corpus */
  demand: number;
  /** change in SHC over the last 30 days, percentage points */
  delta30d: number;
  evidence: EvidenceItem[];
  viva: number;
  doubt: number;
  verifiedAt?: string;
  expiresInMonths?: number;
  note: string;
  /** top industry JD gap flag */
  gap?: boolean;
  breakdown: ShcResult;
}

export interface ShcPreset {
  id: string;
  label: string;
  blurb: string;
  items: EvidenceItem[];
  viva: number;
  doubt: number;
  expected: number;
  expectedState: SkillState;
}

/* ------------------------------------------------------------- tenancy ----- */

export interface Tenant {
  id: string;
  university: string;
  college: string;
  code: string;
  depts: string[];
  students: number;
  placementRate: number;
  isolated?: boolean;
}

export interface StudentProfile {
  id: string;
  name: string;
  initials: string;
  age: number;
  dob: string;
  branch: string;
  year: string;
  cgpa: number;
  liveKt: number;
  deadKt: number;
  offer: string | null;
  offerCtc?: string;
  email: string;
  rollNo: string;
  collegeId: string;
  deptId: string;
  readiness: number;
  verifiedCoverage: number;
}

/* --------------------------------------------------------------- drives ---- */

export type DriveTier = 'Regular' | 'Dream' | 'Super-Dream';

export interface Drive {
  id: string;
  company: string;
  role: string;
  ctc: string;
  tier: DriveTier;
  date: string;
  isoDate: string;
  slot: string;
  venue: string;
  ruleVersion: string;
  status: 'Open' | 'Clash' | 'Scheduled';
  eligible: number;
  applicants: number;
  location: string;
  rounds: string[];
  minCgpa: number;
  requiresSkill?: { skill: string; minShc: number };
  bond?: string;
}

export interface KtRules {
  cgpaMin: number;
  liveKtMax: number;
  deadKtMax: number;
  /** 1 = single-offer lock enforced, 0 = no lock */
  offerLock: number;
  version: string;
  effectiveFrom: string;
  publishedBy: string;
}

export interface RuleVersion {
  version: string;
  effectiveFrom: string;
  publishedBy: string;
  cgpaMin: number;
  liveKtMax: number;
  deadKtMax: number;
  offerLock: number;
  note: string;
}

/* ------------------------------------------------------------- fairness ---- */

export interface FairnessSensitivity {
  cgpa: number;
  liveKt: number;
  deadKt: number;
  offer: number;
}

export interface FairnessGroup {
  id: string;
  label: string;
  pool: number;
  baseSelected: number;
  sens: FairnessSensitivity;
}

export interface FairnessDimension {
  id: string;
  label: string;
  note: string;
  groups: FairnessGroup[];
}

export interface FairnessGroupResult {
  id: string;
  label: string;
  pool: number;
  selected: number;
  rate: number;
}

export interface FairnessDimensionResult {
  id: string;
  label: string;
  note: string;
  groups: FairnessGroupResult[];
  ratio: number;
  pass: boolean;
}

export interface FairnessReport {
  dimensions: FairnessDimensionResult[];
  eligibleVerified: number;
  baselineEligible: number;
  deltaEligible: number;
  worstRatio: number;
  allPass: boolean;
}

/* ---------------------------------------------------------------- audit ---- */

export interface AuditBlock {
  index: number;
  timestamp: string;
  action: string;
  actor: string;
  tenant: string;
  summary: string;
  ruleVersion: string;
  prevHash: string;
  currHash: string;
  tampered?: boolean;
}

export type LedgerState = 'idle' | 'verifying' | 'verified' | 'broken';

export interface ApprovalItem {
  id: string;
  kind: 'Evidence' | 'Rule change' | 'Exemption' | 'Offer lock' | 'Consent';
  student: string;
  skill: string;
  evidence: string;
  shcFrom: number;
  shcTo: number;
  submittedBy: string;
  age: string;
  risk: 'Low' | 'Medium' | 'High';
  status: 'pending' | 'approved' | 'rejected';
  note: string;
  drive?: string;
}

/* -------------------------------------------------------------- recruiter --- */

export interface TalentCandidate {
  id: string;
  name: string;
  initials: string;
  branch: string;
  year: string;
  cgpa: number;
  collegeId: string;
  college: string;
  verifiedSkills: { name: string; shc: number; state: SkillState }[];
  coverage: number;
  readiness: number;
  location: string;
  availability: string;
  reasonCodes: string[];
  stage: PipelineStage;
  offer?: string;
  vcId: string;
}

export type PipelineStage = 'Applied' | 'Shortlisted' | 'Interview' | 'Offer';

/* -------------------------------------------------------------- learning ---- */

export interface MiniTask {
  id: string;
  title: string;
  skill: string;
  kind: 'Lab' | 'Repo' | 'Write-up' | 'Machine test';
  minutes: number;
  points: number;
  blurb: string;
  delta: number;
  targetState: SkillState;
  evidenceLabel: string;
}

export interface TargetCompany {
  id: string;
  company: string;
  role: string;
  ctc: string;
  tier: DriveTier;
  fit: number;
  mustHave: string[];
  gapSkill: string;
  opens: string;
  hires: number;
}

/* ---------------------------------------------------------------- quiz ----- */

export interface AptitudeQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  topic: string;
}

export interface CodingChallenge {
  id: string;
  title: string;
  prompt: string;
  signature: string;
  starter: string;
  solution: string;
  tests: { input: [number[], number]; expected: number[] }[];
  topics: string[];
}

export interface InterviewQuestion {
  id: string;
  prompt: string;
  hint: string;
  keywords: string[];
}

/* ---------------------------------------------------------------- misc ----- */

export interface WorkshopRow {
  skill: string;
  before: number;
  after: number;
  deltaPp: number;
  dropPct: number;
}

export interface KpiCard {
  id: string;
  label: string;
  value: string;
  baseline: string;
  delta: string;
  tone: 'brand' | 'verified' | 'evidence' | 'observed';
  note: string;
}

export interface DriveScheduleItem {
  id: string;
  company: string;
  date: string;
  start: string;
  end: string;
  venue: string;
  owner: string;
}

export interface MailDraft {
  id: string;
  company: string;
  date: string;
  time: string;
  venue: string;
  parsed: boolean;
  issue?: string;
}

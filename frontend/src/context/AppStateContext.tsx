import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  ApprovalItem,
  AuditBlock,
  Drive,
  EvidenceItem,
  KtRules,
  PipelineStage,
  RoleId,
  Skill,
  StudentProfile,
} from '../types/sacchasathi';
import {
  APPROVAL_QUEUE,
  DEFAULT_RULES,
  DRIVES,
  MINI_TASKS,
  PRIMARY_STUDENT,
  SKILLS_INITIAL,
  TALENT_POOL,
  TENANTS,
  UNDER18_STUDENT,
  applyViva,
  auditBlockHash,
  buildAuditChain,
  computeShc,
} from '../data/mockData';

/* ------------------------------------------------------------------ types --- */

export interface SessionState {
  signedIn: boolean;
  tenantId: string;
  deptId: string;
  role: RoleId;
}

export interface DpdpState {
  accepted: boolean;
  minor: boolean;
  purposes: Record<string, boolean>;
  consents: Record<string, boolean>;
  parentalEmail: string;
  parentalPhone: string;
  otpIssued: string | null;
  parentalVerified: boolean;
  parentalToken: string | null;
  trackingLocked: boolean;
  revocations: {
    recruiterDiscovery: boolean;
    analytics: boolean;
    credentialSharing: boolean;
    contactVisibility: boolean;
  };
}

export interface Notice {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'warn' | 'error';
}

export interface MockDriveProgress {
  aptitude: number | null;
  coding: number | null;
  interview: number | null;
}

interface AppStateValue {
  session: SessionState;
  tenantName: string;
  tenantCode: string;
  signIn: (payload: { tenantId: string; deptId: string; role: RoleId }) => void;
  setRole: (role: RoleId) => void;

  student: StudentProfile;
  minorStudent: StudentProfile;
  skills: Skill[];
  getSkill: (id: string) => Skill | undefined;
  passViva: (skillId: 'fastapi' | 'react', vivaScore: number) => void;
  completeTask: (taskId: string) => void;
  resetDemo: () => void;

  dpdp: DpdpState;
  setMinorMode: (minor: boolean) => void;
  acceptDpdp: () => void;
  setPurpose: (id: string, value: boolean) => void;
  setConsent: (id: string, value: boolean) => void;
  setParentalContact: (email: string, phone: string) => void;
  issueOtp: () => void;
  verifyParental: (otp: string) => boolean;
  toggleRevocation: (key: keyof DpdpState['revocations']) => void;

  approvals: ApprovalItem[];
  decideApproval: (id: string, decision: 'approved' | 'rejected') => void;

  auditBlocks: AuditBlock[];
  tamperLedger: () => void;
  restoreLedger: () => void;
  appendAudit: (entry: { action: string; actor: string; summary: string }) => void;

  drives: Drive[];
  resolveClash: () => void;

  rules: KtRules;
  updateRules: (patch: Partial<KtRules>) => void;
  publishRules: () => void;

  pipeline: Record<string, PipelineStage>;
  advanceStage: (candidateId: string, stage: PipelineStage) => void;
  shortlist: string[];
  toggleShortlist: (candidateId: string) => void;
  offers: Record<string, string>;
  recordOffer: (candidateId: string, offer: string) => void;

  mockDrive: MockDriveProgress;
  recordDriveRound: (round: keyof MockDriveProgress, score: number) => void;

  notices: Notice[];
  notify: (text: string, tone?: Notice['tone']) => void;
  dismissNotice: (id: number) => void;
}

const AppStateContext = createContext<AppStateValue | undefined>(undefined);

/* ----------------------------------------------------------------- helpers -- */

const initialStateDpdp: DpdpState = {
  accepted: false,
  minor: true,
  purposes: { p1: true, p2: true, p3: true, p4: false },
  consents: { c1: false, c2: true, c3: true, c4: false },
  parentalEmail: '',
  parentalPhone: '',
  otpIssued: null,
  parentalVerified: false,
  parentalToken: null,
  trackingLocked: true,
  revocations: {
    recruiterDiscovery: false,
    analytics: false,
    credentialSharing: false,
    contactVisibility: false,
  },
};

const cloneSkills = (): Skill[] => SKILLS_INITIAL.map((skill) => ({ ...skill }));

const pipelineSeed: Record<string, PipelineStage> = TALENT_POOL.reduce(
  (acc, candidate) => ({ ...acc, [candidate.id]: candidate.stage }),
  {} as Record<string, PipelineStage>,
);

/* ----------------------------------------------------------------- provider -- */

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({
    signedIn: false,
    tenantId: 'dj',
    deptId: 'AI & Data Science',
    role: 'student',
  });
  const [skills, setSkills] = useState<Skill[]>(cloneSkills);
  const [dpdp, setDpdp] = useState<DpdpState>(initialStateDpdp);
  const [approvals, setApprovals] = useState<ApprovalItem[]>(APPROVAL_QUEUE.map((a) => ({ ...a })));
  const [auditBlocks, setAuditBlocks] = useState<AuditBlock[]>(() => buildAuditChain());
  const [drives, setDrives] = useState<Drive[]>(DRIVES.map((d) => ({ ...d })));
  const [rules, setRules] = useState<KtRules>({ ...DEFAULT_RULES });
  const [pipeline, setPipeline] = useState<Record<string, PipelineStage>>(pipelineSeed);
  const [shortlist, setShortlist] = useState<string[]>(['t-ananya', 't-aditya']);
  const [offers, setOffers] = useState<Record<string, string>>({ 't-meera': 'BharatPay Tech · ₹6.0 LPA' });
  const [mockDrive, setMockDrive] = useState<MockDriveProgress>({
    aptitude: null,
    coding: null,
    interview: null,
  });
  const [notices, setNotices] = useState<Notice[]>([]);
  const noticeId = useRef(0);
  const completedTasks = useRef<string[]>([]);

  const tenant = TENANTS.find((t) => t.id === session.tenantId) ?? TENANTS[0];

  const notify = useCallback((text: string, tone: Notice['tone'] = 'info') => {
    noticeId.current += 1;
    const id = noticeId.current;
    setNotices((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setNotices((prev) => prev.filter((notice) => notice.id !== id));
    }, 4200);
  }, []);

  const dismissNotice = useCallback((id: number) => {
    setNotices((prev) => prev.filter((notice) => notice.id !== id));
  }, []);

  const appendAudit = useCallback(
    (entry: { action: string; actor: string; summary: string }) => {
      setAuditBlocks((prev) => {
        const prevHash = prev.length ? prev[prev.length - 1].currHash : '0'.repeat(64);
        const draft = {
          index: prev.length + 1,
          timestamp: new Date().toISOString(),
          tenant: tenant.code,
          ruleVersion: rules.version,
          prevHash,
          ...entry,
        };
        return [...prev, { ...draft, currHash: auditBlockHash(draft) }];
      });
    },
    [rules.version, tenant.code],
  );

  const signIn = useCallback(
    (payload: { tenantId: string; deptId: string; role: RoleId }) => {
      setSession({ signedIn: true, ...payload });
      notify(`Signed in as ${payload.role === 'tpo' ? 'T&P Officer' : payload.role === 'recruiter' ? 'Recruiter' : 'Student'}`, 'success');
    },
    [notify],
  );

  const setRole = useCallback((role: RoleId) => {
    setSession((prev) => ({ ...prev, role, signedIn: true }));
  }, []);

  const getSkill = useCallback((id: string) => skills.find((s) => s.id === id), [skills]);

  const passViva = useCallback(
    (skillId: 'fastapi' | 'react', vivaScore: number) => {
      const current = skills.find((skill) => skill.id === skillId);
      if (!current) return;
      // Calibrated so a cleared mutation viva reaches the deck targets:
      // FastAPI 15% → 88%, React 50% → 82%.
      const target = skillId === 'fastapi' ? 0.86 : 0.64;
      const updated = applyViva(current, Math.max(target, vivaScore));
      setSkills((prev) => prev.map((skill) => (skill.id === skillId ? updated : skill)));
      appendAudit({
        action: 'VIVA_PASS',
        actor: 'Dr. Anjali Mehta · T&P Officer',
        summary: `${updated.name} mutation viva cleared · SHC ${updated.shc}% · W3C VC queued`,
      });
      notify(`${updated.name} is now ${updated.shc}% — Verifiable Credential signed.`, 'success');
    },
    [appendAudit, notify, skills],
  );

  const completeTask = useCallback(
    (taskId: string) => {
      const task = MINI_TASKS.find((t) => t.id === taskId);
      if (!task) return;
      if (completedTasks.current.includes(taskId)) {
        notify('This proof task is already linked to your graph.', 'warn');
        return;
      }
      completedTasks.current = [...completedTasks.current, taskId];
      const currentSkill = skills.find((skill) => skill.name === task.skill);
      if (!currentSkill) return;

      const item: EvidenceItem = {
        id: `task-${task.id}`,
        channel: task.kind === 'Machine test' ? 'tests' : task.kind === 'Write-up' ? 'labs' : 'code',
        label: task.evidenceLabel,
        detail: `${task.kind} · ${task.minutes} min · agent-verified against rubric`,
        q: 0.9,
        a: 0.92,
        deltaT: 0,
        halfLife: currentSkill.halfLife,
        cap: task.kind === 'Machine test' ? 0.65 : 0.6,
        source:
          task.kind === 'Machine test' ? 'machine-test' : task.kind === 'Write-up' ? 'lab' : 'github',
      };
      const nextEvidence = [...currentSkill.evidence, item];
      const breakdown = computeShc({
        items: nextEvidence,
        viva: currentSkill.viva,
        doubt: currentSkill.doubt,
      });
      const nextSkill: Skill = {
        ...currentSkill,
        evidence: nextEvidence,
        breakdown,
        shc: Math.round(breakdown.shc * 100),
        state: breakdown.state,
        verifiedAt:
          breakdown.state === 'Verified'
            ? new Date().toISOString().slice(0, 10)
            : currentSkill.verifiedAt,
        note: `${task.title} verified — ${task.evidenceLabel}`,
      };
      setSkills((prev) => prev.map((skill) => (skill.id === nextSkill.id ? nextSkill : skill)));

      appendAudit({
        action: 'EVIDENCE_LINK',
        actor: 'Agent · Proof Task Runner',
        summary: `${task.skill} proof task completed · ${task.title} · SHC now ${nextSkill.shc}%`,
      });
      notify(`${task.skill} evidence linked — now ${nextSkill.shc}% (${nextSkill.state}).`, 'success');
    },
    [appendAudit, notify, skills],
  );

  const resetDemo = useCallback(() => {
    completedTasks.current = [];
    setSkills(cloneSkills());
    setDpdp(initialStateDpdp);
    setApprovals(APPROVAL_QUEUE.map((a) => ({ ...a })));
    setAuditBlocks(buildAuditChain());
    setDrives(DRIVES.map((d) => ({ ...d })));
    setRules({ ...DEFAULT_RULES });
    setPipeline(pipelineSeed);
    setShortlist(['t-ananya', 't-aditya']);
    setOffers({ 't-meera': 'BharatPay Tech · ₹6.0 LPA' });
    setMockDrive({ aptitude: null, coding: null, interview: null });
    notify('Demo state reset to the seeded pitch-deck data.', 'info');
  }, [notify]);

  /* ------------------------------------------------------------------ DPDP --- */

  const setMinorMode = useCallback((minor: boolean) => {
    setDpdp((prev) => ({
      ...prev,
      minor,
      trackingLocked: minor ? true : prev.trackingLocked,
      purposes: { ...prev.purposes, p4: minor ? false : prev.purposes.p4 },
      consents: { ...prev.consents, c4: minor ? false : prev.consents.c4 },
    }));
  }, []);

  const acceptDpdp = useCallback(() => {
    setDpdp((prev) => ({ ...prev, accepted: true }));
    appendAudit({
      action: 'DPDP_CONSENT',
      actor: 'DPDP Consent Service',
      summary: dpdp.minor
        ? 'Consent receipt issued · minor flow · behavioural tracking locked under Rule 10'
        : 'Consent receipt issued · adult data principal · purpose-limited',
    });
    notify('Consent receipt stored. You can revoke any purpose at any time.', 'success');
  }, [appendAudit, dpdp.minor, notify]);

  const setPurpose = useCallback((id: string, value: boolean) => {
    setDpdp((prev) => {
      if (prev.minor && id === 'p4') {
        return prev;
      }
      return { ...prev, purposes: { ...prev.purposes, [id]: value } };
    });
  }, []);

  const setConsent = useCallback((id: string, value: boolean) => {
    setDpdp((prev) => {
      if (prev.minor && id === 'c4') return prev;
      return { ...prev, consents: { ...prev.consents, [id]: value } };
    });
  }, []);

  const setParentalContact = useCallback((email: string, phone: string) => {
    setDpdp((prev) => ({ ...prev, parentalEmail: email, parentalPhone: phone }));
  }, []);

  const issueOtp = useCallback(() => {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setDpdp((prev) => ({ ...prev, otpIssued: otp }));
    notify(`Demo OTP sent to guardian: ${otp}`, 'info');
  }, [notify]);

  const verifyParental = useCallback(
    (otp: string) => {
      const ok = !!dpdp.otpIssued && otp.trim() === dpdp.otpIssued;
      if (ok) {
        const token = `pc:dj:${Math.random().toString(36).slice(2, 10)}:${Date.now().toString(36)}`;
        setDpdp((prev) => ({ ...prev, parentalVerified: true, parentalToken: token }));
        appendAudit({
          action: 'PARENTAL_CONSENT',
          actor: 'DPDP Consent Service',
          summary: `Verifiable parental consent token ${token.slice(0, 18)}… issued for a minor data principal`,
        });
        notify('Parental consent verified — token minted.', 'success');
      } else {
        notify('That OTP does not match. Try the 6-digit demo code shown above.', 'error');
      }
      return ok;
    },
    [appendAudit, dpdp.otpIssued, notify],
  );

  const toggleRevocation = useCallback(
    (key: keyof DpdpState['revocations']) => {
      setDpdp((prev) => {
        const next = { ...prev.revocations, [key]: !prev.revocations[key] };
        return { ...prev, revocations: next };
      });
      notify('Privacy preference updated — downstream recruiter views reflect it instantly.', 'warn');
    },
    [notify],
  );

  /* -------------------------------------------------------------- approvals --- */

  const decideApproval = useCallback(
    (id: string, decision: 'approved' | 'rejected') => {
      let label = '';
      setApprovals((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          label = `${item.student} · ${item.skill}`;
          return { ...item, status: decision };
        }),
      );
      appendAudit({
        action: decision === 'approved' ? 'APPROVAL_GRANT' : 'APPROVAL_DENY',
        actor: 'Dr. Anjali Mehta · T&P Officer',
        summary: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${label} · human-in-the-loop decision`,
      });
      notify(`${label} ${decision}.`, decision === 'approved' ? 'success' : 'warn');
    },
    [appendAudit, notify],
  );

  /* ----------------------------------------------------------------- ledger --- */

  const tamperLedger = useCallback(() => {
    setAuditBlocks((prev) =>
      prev.map((block) =>
        block.index === 3
          ? {
              ...block,
              tampered: true,
              summary: 'BharatPay Tech offer accepted · single-offer lock applied to 41 students (edited directly in DB)',
            }
          : block,
      ),
    );
    notify('Block #3 mutated directly in the database — verify the chain to catch it.', 'error');
  }, [notify]);

  const restoreLedger = useCallback(() => {
    setAuditBlocks(buildAuditChain());
    notify('Ledger rebuilt from the signed seed — all 6 blocks valid again.', 'success');
  }, [notify]);

  /* ----------------------------------------------------------------- drives --- */

  const resolveClash = useCallback(() => {
    setDrives((prev) =>
      prev.map((drive) =>
        drive.id === 'drive-cloudscale'
          ? { ...drive, date: '15 Jan 2027', isoDate: '2027-01-15', slot: '11:00 IST', venue: 'Seminar Hall B', status: 'Scheduled' }
          : drive,
      ),
    );
    appendAudit({
      action: 'SCHEDULE_MOVE',
      actor: 'Agent · Clash Resolver',
      summary: 'CloudScale India moved to 15 Jan 2027 · 11:00 · Seminar Hall B (no overlap)',
    });
    notify('Clash resolved — CloudScale moved to 15 Jan, 11:00, Hall B.', 'success');
  }, [appendAudit, notify]);

  /* ------------------------------------------------------------------ rules --- */

  const updateRules = useCallback((patch: Partial<KtRules>) => {
    setRules((prev) => ({ ...prev, ...patch }));
  }, []);

  const publishRules = useCallback(() => {
    const nextVersion = rules.version === 'v1.4' ? 'v1.5' : rules.version;
    setRules((prev) => ({ ...prev, version: nextVersion, effectiveFrom: new Date().toISOString().slice(0, 10) }));
    appendAudit({
      action: 'RULE_PUBLISH',
      actor: 'Dr. Anjali Mehta · T&P Officer',
      summary: `Published ${nextVersion} · CGPA ≥ ${rules.cgpaMin.toFixed(1)} · Live KT ≤ ${rules.liveKtMax} · Dead KT ≤ ${rules.deadKtMax} · offer lock ${rules.offerLock}`,
    });
    notify(`${nextVersion} published and signed into the audit ledger.`, 'success');
  }, [appendAudit, notify, rules]);

  /* -------------------------------------------------------------- recruiter --- */

  const advanceStage = useCallback(
    (candidateId: string, stage: PipelineStage) => {
      setPipeline((prev) => ({ ...prev, [candidateId]: stage }));
      notify(`${TALENT_POOL.find((c) => c.id === candidateId)?.name ?? 'Candidate'} moved to ${stage}.`, 'info');
    },
    [notify],
  );

  const toggleShortlist = useCallback(
    (candidateId: string) => {
      setShortlist((prev) =>
        prev.includes(candidateId) ? prev.filter((id) => id !== candidateId) : [...prev, candidateId],
      );
    },
    [],
  );

  const recordOffer = useCallback(
    (candidateId: string, offer: string) => {
      setOffers((prev) => ({ ...prev, [candidateId]: offer }));
      setPipeline((prev) => ({ ...prev, [candidateId]: 'Offer' }));
      appendAudit({
        action: 'OFFER_RELEASE',
        actor: 'Recruiter · verified partner',
        summary: `Offer released to ${TALENT_POOL.find((c) => c.id === candidateId)?.name ?? candidateId} · ${offer} · single-offer lock applied`,
      });
      notify('Offer released and offer-lock recorded in the ledger.', 'success');
    },
    [appendAudit, notify],
  );

  const recordDriveRound = useCallback((round: keyof MockDriveProgress, score: number) => {
    setMockDrive((prev) => ({ ...prev, [round]: score }));
  }, []);

  const value = useMemo<AppStateValue>(
    () => ({
      session,
      tenantName: tenant.college,
      tenantCode: tenant.code,
      signIn,
      setRole,
      student: PRIMARY_STUDENT,
      minorStudent: UNDER18_STUDENT,
      skills,
      getSkill,
      passViva,
      completeTask,
      resetDemo,
      dpdp,
      setMinorMode,
      acceptDpdp,
      setPurpose,
      setConsent,
      setParentalContact,
      issueOtp,
      verifyParental,
      toggleRevocation,
      approvals,
      decideApproval,
      auditBlocks,
      tamperLedger,
      restoreLedger,
      appendAudit,
      drives,
      resolveClash,
      rules,
      updateRules,
      publishRules,
      pipeline,
      advanceStage,
      shortlist,
      toggleShortlist,
      offers,
      recordOffer,
      mockDrive,
      recordDriveRound,
      notices,
      notify,
      dismissNotice,
    }),
    [
      session,
      tenant.college,
      tenant.code,
      signIn,
      setRole,
      skills,
      getSkill,
      passViva,
      completeTask,
      resetDemo,
      dpdp,
      setMinorMode,
      acceptDpdp,
      setPurpose,
      setConsent,
      setParentalContact,
      issueOtp,
      verifyParental,
      toggleRevocation,
      approvals,
      decideApproval,
      auditBlocks,
      tamperLedger,
      restoreLedger,
      appendAudit,
      drives,
      resolveClash,
      rules,
      updateRules,
      publishRules,
      pipeline,
      advanceStage,
      shortlist,
      toggleShortlist,
      offers,
      recordOffer,
      mockDrive,
      recordDriveRound,
      notices,
      notify,
      dismissNotice,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CONSENT_ITEMS, CONSENT_PURPOSES, CONSENT_RECEIPT } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { NeuButton } from '../../components/ui/NeuButton';
import { NeuToggle } from '../../components/ui/NeuToggle';
import { SkillStateBadge } from '../../components/ui/SkillStateBadge';

const STEPS = ['Purpose', 'Minimisation', 'Consent', 'Minor gate', 'Review'];

export default function DpdpConsentOnboardingPage() {
  const navigate = useNavigate();
  const {
    dpdp,
    minorStudent,
    student,
    setMinorMode,
    setPurpose,
    setConsent,
    issueOtp,
    verifyParental,
    acceptDpdp,
    notify,
  } = useAppState();

  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [done, setDone] = useState(false);

  const persona = dpdp.minor ? minorStudent : student;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const phoneValid = /^[6-9]\d{9}$/.test(phone.replace(/\s/g, ''));
  const requiredConsentGiven = dpdp.consents.c1;
  const minorGateOpen = !dpdp.minor || dpdp.parentalVerified;
  const canSubmit = requiredConsentGiven && minorGateOpen;

  const progress = useMemo(() => ((step + 1) / STEPS.length) * 100, [step]);

  const next = () => {
    if (step === 2 && !requiredConsentGiven) {
      notify('The data-processing acknowledgement is mandatory. Tick consent item 1 to continue.', 'warn');
      return;
    }
    if (step === 3 && !minorGateOpen) {
      notify('Rule 10 blocks a minor profile until verifiable parental consent is recorded.', 'error');
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const submit = () => {
    if (!canSubmit) {
      notify('Complete the mandatory acknowledgement and guardian gate first.', 'warn');
      return;
    }
    acceptDpdp();
    setDone(true);
  };

  const requestOtp = () => {
    if (!emailValid || !phoneValid) {
      notify('Enter a valid guardian email and a 10-digit Indian mobile number.', 'warn');
      return;
    }
    setParentalContactSafe(email, phone);
    issueOtp();
  };

  // captured from context to keep the OTP request atomic
  const { setParentalContact } = useAppState();
  function setParentalContactSafe(nextEmail: string, nextPhone: string) {
    setParentalContact(nextEmail, nextPhone);
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="neu-btn flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold"
          >
            <ArrowLeft size={13} /> Back to login
          </button>
          <div className="flex items-center gap-2 rounded-full px-3 py-1.5" style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 2px 2px 6px var(--shadow-dark), inset -2px -2px 6px var(--shadow-light)' }}>
            <ShieldCheck size={13} style={{ color: '#4F46E5' }} />
            <span className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">
              DPDP Act 2023 · Rules 2025
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          <div>
            <div className="mb-4">
              <p className="label-caps">Screen 2 · Consent onboarding</p>
              <h1 className="mt-1.5 text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">
                Data you can defend, consent you can revoke.
              </h1>
              <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-ink-soft">
                Purpose-limited collection, a mandatory acknowledgement, and an automatic
                under-18 gate that locks behavioural tracking until a guardian consents.
              </p>
            </div>

            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-ink-soft">
                <span>
                  Step {step + 1} of {STEPS.length} · {STEPS[step]}
                </span>
                <span className="tabular">{Math.round(progress)}%</span>
              </div>
              <div className="neu-in-sm h-2.5 w-full overflow-hidden" style={{ borderRadius: 999 }}>
                <motion.div
                  animate={{ width: `${progress}%` }}
                  transition={{ type: 'spring', stiffness: 160, damping: 22 }}
                  className="h-2.5 rounded-full"
                  style={{ backgroundColor: '#4F46E5' }}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {STEPS.map((label, index) => (
                  <span
                    key={label}
                    className="rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wide"
                    style={{
                      backgroundColor: index === step ? '#4F46E5' : 'var(--surface)',
                      color: index === step ? '#FFFFFF' : index < step ? '#10B981' : 'var(--ink-soft)',
                      boxShadow: index === step ? 'none' : 'var(--out-sm)',
                    }}
                  >
                    {index < step ? '✓ ' : ''}
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="neu-out p-5 sm:p-6" style={{ borderRadius: 24 }}>
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
              >
                  {step === 0 ? (
                    <div>
                      <h2 className="text-[15px] font-bold text-ink">Step 1 · Purpose of processing</h2>
                      <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">
                        Each purpose is separately consented and separately revocable. Mandatory
                        purposes are the minimum needed to run a placement cell lawfully.
                      </p>
                      <div className="mt-4 space-y-2.5">
                        {CONSENT_PURPOSES.map((purpose) => (
                          <div
                            key={purpose.id}
                            className="rounded-2xl px-3.5 py-3"
                            style={{
                              backgroundColor: 'var(--surface-alt)',
                              boxShadow:
                                'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)',
                            }}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-[12px] font-bold text-ink">{purpose.title}</p>
                                <p className="mt-0.5 text-[10.5px] leading-snug text-ink-soft">
                                  {purpose.purpose}
                                </p>
                                <p className="mt-1 text-[9px] font-semibold uppercase tracking-wide text-ink-soft">
                                  {purpose.basis}
                                </p>
                              </div>
                              {purpose.required ? (
                                <span className="shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wide" style={{ backgroundColor: '#4F46E5', color: '#FFFFFF' }}>
                                  Required
                                </span>
                              ) : (
                                <NeuToggle
                                  checked={dpdp.purposes[purpose.id]}
                                  onChange={(value) => setPurpose(purpose.id, value)}
                                  disabled={purpose.id === 'p4' && dpdp.minor}
                                  size="sm"
                                  tone="#4F46E5"
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex items-center gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                        <Lock size={13} style={{ color: '#F59E0B' }} />
                        <p className="text-[10px] leading-snug text-ink-soft">
                          Behavioural analytics is force-disabled for minors under Rule 10 — the
                          toggle stays locked.
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {step === 1 ? (
                    <div>
                      <h2 className="text-[15px] font-bold text-ink">Step 2 · Data minimisation</h2>
                      <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">
                        SacchaSathi stores evidence hashes and confidence scores — never your raw
                        repositories, passwords or biometrics.
                      </p>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                          <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: '#10B981' }}>
                            Stored
                          </p>
                          <ul className="mt-2 space-y-1.5 text-[10.5px] leading-snug text-ink-soft">
                            <li>• Verified skill SHC scores + channel breakdown</li>
                            <li>• Commit-author attribution percentages</li>
                            <li>• Machine-test results and artefact hashes</li>
                            <li>• Consent receipts with timestamps</li>
                          </ul>
                        </div>
                        <div className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                          <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: '#EF4444' }}>
                            Never stored
                          </p>
                          <ul className="mt-2 space-y-1.5 text-[10.5px] leading-snug text-ink-soft">
                            <li>• Raw source code or full repositories</li>
                            <li>• Guardian and student contact in analytics tables</li>
                            <li>• Biometrics, caste certificates or Aadhaar numbers</li>
                            <li>• AI-detector scores (0% penalty, see Pan et al.)</li>
                          </ul>
                        </div>
                      </div>
                      <div className="mt-4 rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-bold text-ink">Retention</p>
                          <span className="tabular text-[10.5px] text-ink-soft">{CONSENT_RECEIPT.retention}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-bold text-ink">Grievance officer</p>
                          <span className="text-[10.5px] text-ink-soft">{CONSENT_RECEIPT.grievance}</span>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {step === 2 ? (
                    <div>
                      <h2 className="text-[15px] font-bold text-ink">Step 3 · Your consent</h2>
                      <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">
                        Item 1 is a mandatory acknowledgement of the notice. Everything else is
                        opt-in and revocable at any time.
                      </p>
                      <div className="mt-4 space-y-2.5">
                        {CONSENT_ITEMS.map((item, index) => (
                          <div key={item.id} className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex gap-2">
                                <span className="tabular mt-0.5 text-[10px] font-bold text-ink-soft">
                                  {String(index + 1).padStart(2, '0')}
                                </span>
                                <p className="text-[10.5px] leading-relaxed text-ink-soft">{item.label}</p>
                              </div>
                              <NeuToggle
                                checked={dpdp.consents[item.id]}
                                onChange={(value) => setConsent(item.id, value)}
                                size="sm"
                                disabled={item.id === 'c4' && dpdp.minor}
                                tone={item.required ? '#10B981' : '#4F46E5'}
                              />
                            </div>
                            {item.required ? (
                              <p className="mt-1.5 pl-6 text-[9px] font-bold uppercase tracking-wide" style={{ color: '#EF4444' }}>
                                Required to proceed
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {step === 3 ? (
                    <div>
                      <h2 className="text-[15px] font-bold text-ink">Step 4 · Age gate (Rule 10)</h2>
                      <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">
                        The date of birth on the academic record decides the flow — not a
                        self-declared checkbox.
                      </p>

                      <div className="mt-4 rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                        <NeuToggle
                          checked={dpdp.minor}
                          onChange={(value) => setMinorMode(value)}
                          label="Data principal is under 18 (Aarav Kulkarni, age 17)"
                          description={`DOB ${minorStudent.dob} · ${minorStudent.rollNo} · ${minorStudent.branch}`}
                          tone="#EF4444"
                          showStateText
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface)' }}>
                          <p className="label-caps">Persona</p>
                          <p className="mt-1 text-[12px] font-bold text-ink">{persona.name}</p>
                          <p className="text-[10px] text-ink-soft">
                            Age {persona.age} · {persona.branch.split(' ')[0]} · CGPA {persona.cgpa}
                          </p>
                        </div>
                        <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface)' }}>
                          <p className="label-caps">Tracking state</p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <SkillStateBadge state={dpdp.trackingLocked ? 'Expired' : 'Verified'} size="xs" />
                            <span className="text-[10px] font-semibold text-ink-soft">
                              {dpdp.trackingLocked ? 'Locked' : 'Active'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {dpdp.minor ? (
                        <div className="mt-4 rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                          <div className="flex items-center gap-2">
                            <TriangleAlert size={13} style={{ color: '#EF4444' }} />
                            <p className="text-[11px] font-bold text-ink">
                              Verifiable parental consent required
                            </p>
                          </div>
                          <p className="mt-1 text-[10px] leading-snug text-ink-soft">
                            Behavioural tracking is locked. A guardian must verify a one-time code
                            before any recruiter discovery is enabled.
                          </p>

                          {!dpdp.parentalVerified ? (
                            <div className="mt-3 space-y-2.5">
                              <div className="grid gap-2 sm:grid-cols-2">
                                <div>
                                  <label className="label-caps" htmlFor="guardian-email">
                                    Guardian email
                                  </label>
                                  <div className="mt-1 flex items-center gap-1.5 rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface)', boxShadow: 'inset 2px 2px 5px var(--shadow-dark), inset -2px -2px 5px var(--shadow-light)' }}>
                                    <Mail size={12} className="shrink-0 text-ink-soft" />
                                    <input
                                      id="guardian-email"
                                      value={email}
                                      onChange={(event) => setEmail(event.target.value)}
                                      placeholder="guardian@example.com"
                                      className="w-full bg-transparent text-[11px] text-ink outline-none"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="label-caps" htmlFor="guardian-phone">
                                    Guardian mobile
                                  </label>
                                  <div className="mt-1 flex items-center gap-1.5 rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface)', boxShadow: 'inset 2px 2px 5px var(--shadow-dark), inset -2px -2px 5px var(--shadow-light)' }}>
                                    <Smartphone size={12} className="shrink-0 text-ink-soft" />
                                    <input
                                      id="guardian-phone"
                                      value={phone}
                                      onChange={(event) => setPhone(event.target.value)}
                                      placeholder="98XXXXXXXX"
                                      inputMode="numeric"
                                      className="w-full bg-transparent text-[11px] text-ink outline-none"
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <NeuButton size="sm" onClick={requestOtp} icon={Smartphone}>
                                  Send OTP to guardian
                                </NeuButton>
                                {dpdp.otpIssued ? (
                                  <span className="tabular rounded-lg px-2 py-1 text-[10px] font-bold" style={{ backgroundColor: '#4F46E5', color: '#FFFFFF' }}>
                                    Demo OTP {dpdp.otpIssued}
                                  </span>
                                ) : null}
                              </div>

                              {dpdp.otpIssued ? (
                                <div className="flex flex-wrap items-end gap-2">
                                  <div className="min-w-[140px] flex-1">
                                    <label className="label-caps" htmlFor="guardian-otp">
                                      Enter 6-digit code
                                    </label>
                                    <input
                                      id="guardian-otp"
                                      value={otp}
                                      onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                                      placeholder="••••••"
                                      className="tabular mt-1 w-full rounded-xl px-3 py-2 text-[13px] font-bold text-ink outline-none"
                                      style={{ backgroundColor: 'var(--surface)', boxShadow: 'inset 2px 2px 5px var(--shadow-dark), inset -2px -2px 5px var(--shadow-light)' }}
                                    />
                                  </div>
                                  <NeuButton
                                    variant="success"
                                    size="sm"
                                    icon={BadgeCheck}
                                    onClick={() => {
                                      if (verifyParental(otp)) setOtp('');
                                    }}
                                  >
                                    Verify consent
                                  </NeuButton>
                                </div>
                              ) : null}
                            </div>
                          ) : (
                            <div className="mt-3 rounded-xl px-3 py-2.5" style={{ backgroundColor: '#10B981' }}>
                              <p className="text-[10.5px] font-bold text-white">Parental consent verified</p>
                              <p className="tabular mt-0.5 break-all text-[9px] text-white opacity-90">
                                Token {dpdp.parentalToken}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-4 rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
                          <p className="text-[11px] font-bold text-ink">Adult data principal</p>
                          <p className="mt-1 text-[10px] leading-snug text-ink-soft">
                            {student.name} is 20. No guardian token is required; behavioural
                            analytics is opt-in on step 1.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : null}

                  {step === 4 ? (
                    <div>
                      <h2 className="text-[15px] font-bold text-ink">Step 5 · Review &amp; give consent</h2>
                      <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">
                        This receipt is written to the audit ledger with a SHA-256 hash. You can
                        revoke any optional purpose later from Drives &amp; Privacy.
                      </p>

                      <div className="mt-4 space-y-2">
                        {[
                          {
                            label: 'Persona',
                            value: `${persona.name} · age ${persona.age} · ${persona.rollNo}`,
                          },
                          {
                            label: 'Fiduciary',
                            value: CONSENT_RECEIPT.fiduciary,
                          },
                          {
                            label: 'Notice version',
                            value: CONSENT_RECEIPT.noticeId,
                          },
                          {
                            label: 'Purposes enabled',
                            value: CONSENT_PURPOSES.filter((p) => p.required || dpdp.purposes[p.id])
                              .map((p) => p.title.split(' ')[0])
                              .join(' · '),
                          },
                          {
                            label: 'Tracking',
                            value: dpdp.trackingLocked ? 'Locked (minor)' : 'Opt-in available',
                          },
                          {
                            label: 'Guardian token',
                            value: dpdp.minor ? (dpdp.parentalToken ?? 'Not issued') : 'Not required (adult)',
                          },
                        ].map((row) => (
                          <div
                            key={row.label}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2"
                            style={{ backgroundColor: 'var(--surface-alt)' }}
                          >
                            <span className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                              {row.label}
                            </span>
                            <span className="max-w-[70%] break-words text-right text-[10.5px] font-semibold text-ink">
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>

                      {!canSubmit ? (
                        <div className="mt-3 flex items-start gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: '#EF4444' }}>
                          <TriangleAlert size={13} className="mt-0.5 shrink-0 text-white" />
                          <p className="text-[10px] font-semibold leading-snug text-white">
                            {!requiredConsentGiven
                              ? 'Tick acknowledgement item 1 on step 3.'
                              : 'Verify the guardian OTP before submitting a minor profile.'}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
              </motion.div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <NeuButton
                  size="sm"
                  icon={ArrowLeft}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                >
                  Back
                </NeuButton>
                {step < STEPS.length - 1 ? (
                  <NeuButton variant="primary" size="md" iconRight={ChevronRight} onClick={next}>
                    Continue
                  </NeuButton>
                ) : (
                  <NeuButton variant="primary" size="md" iconRight={ArrowRight} onClick={submit} disabled={!canSubmit}>
                    Give consent &amp; continue
                  </NeuButton>
                )}
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="neu-out p-4" style={{ borderRadius: 22 }}>
              <p className="label-caps">Why this matters</p>
              <div className="mt-2 space-y-3">
                {[
                  {
                    title: 'Rule 10 · children',
                    body: 'Verifiable parental consent + tracking lock below 18. No dark patterns, no pre-ticked optional consents.',
                  },
                  {
                    title: 'Purpose limitation',
                    body: 'Recruiter discovery is a separate purpose from eligibility scoring, so a student can opt out of one and keep the other.',
                  },
                  {
                    title: 'Auditable receipt',
                    body: 'Every consent and revocation lands in the SHA-256 chain — the same ledger naac exports point at.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: '#4F46E5' }}>
                      <Check size={11} className="text-white" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[10px] leading-snug text-ink-soft">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="neu-in p-4" style={{ borderRadius: 22 }}>
              <div className="flex items-center gap-2">
                <UserRound size={14} style={{ color: '#4F46E5' }} />
                <p className="text-[11px] font-bold text-ink">Persona switch</p>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-ink-soft">
                Toggle the age gate on step 4 to compare the minor and adult flows.
              </p>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-ink-soft">Aarav Kulkarni</span>
                  <span className="font-semibold text-ink">17 · minor</span>
                </div>
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-ink-soft">Rahul Deshmukh</span>
                  <span className="font-semibold text-ink">20 · adult</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl px-4 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
              <p className="text-[9.5px] leading-relaxed text-ink-soft">
                <span className="font-bold text-ink">Prototype note:</span> the OTP is displayed
                on screen because no SMS gateway is wired up. In production it is delivered by the
                consent service and never logged.
              </p>
            </div>
          </aside>
        </div>
      </div>

      <AnimatePresence>
        {done ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ backgroundColor: 'rgba(30, 27, 58, 0.45)' }}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="w-full max-w-lg p-6"
              style={{ backgroundColor: 'var(--surface)', borderRadius: 26, boxShadow: 'var(--out)' }}
              role="dialog"
              aria-modal="true"
              aria-label="Consent receipt"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: '#10B981' }}>
                    <Check size={20} className="text-white" />
                  </span>
                  <div>
                    <p className="text-[15px] font-bold text-ink">Consent recorded</p>
                    <p className="text-[10px] text-ink-soft">{CONSENT_RECEIPT.noticeId}</p>
                  </div>
                </div>
                <SkillStateBadge state="Verified" size="xs" />
              </div>

              <div className="mt-4 space-y-2">
                {[
                  { label: 'Data principal', value: `${persona.name} · ${persona.rollNo}` },
                  { label: 'Fiduciary', value: CONSENT_RECEIPT.fiduciary },
                  { label: 'Retention', value: CONSENT_RECEIPT.retention },
                  { label: 'Tracking', value: dpdp.trackingLocked ? 'Locked · minor' : 'Available' },
                  {
                    label: 'Guardian token',
                    value: dpdp.minor ? (dpdp.parentalToken ?? '—') : 'Not required',
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-3 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                    <span className="text-[9.5px] font-bold uppercase tracking-wide text-ink-soft">
                      {row.label}
                    </span>
                    <span className="tabular max-w-[64%] break-all text-right text-[10px] font-semibold text-ink">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-[10px] leading-snug text-ink-soft">
                Receipt hashed into audit ledger block #{dpdp.minor ? '6' : '6'} · grievance{' '}
                {CONSENT_RECEIPT.grievance}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <NeuButton variant="primary" size="sm" iconRight={ArrowRight} onClick={() => navigate('/student/skills')}>
                  Open student dashboard
                </NeuButton>
                <NeuButton size="sm" icon={ShieldCheck} onClick={() => navigate('/student/privacy')}>
                  Manage privacy
                </NeuButton>
                <NeuButton variant="ghost" size="sm" onClick={() => navigate('/')}>
                  Back to login
                </NeuButton>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

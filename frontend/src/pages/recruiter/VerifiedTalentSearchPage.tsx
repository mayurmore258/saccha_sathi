import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Filter,
  Lock,
  MapPin,
  Search,
  ShieldOff,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { STATE_META, TALENT_POOL } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import type { TalentCandidate } from '../../types/sacchasathi';
import { MiniBar, NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { NeuSlider } from '../../components/ui/NeuSlider';
import { NeuToggle } from '../../components/ui/NeuToggle';

const ALL_SKILLS = Array.from(
  new Set(TALENT_POOL.flatMap((candidate) => candidate.verifiedSkills.map((skill) => skill.name))),
).sort();

const BRANCHES = Array.from(new Set(TALENT_POOL.map((candidate) => candidate.branch))).sort();

export default function VerifiedTalentSearchPage() {
  const { shortlist, toggleShortlist, notify } = useAppState();
  const navigate = useNavigate();

  const [scope, setScope] = useState<'dj' | 'vpp' | 'all'>('dj');
  const [skill, setSkill] = useState('All skills');
  const [minShc, setMinShc] = useState(70);
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [branch, setBranch] = useState('All branches');
  const [grantRequested, setGrantRequested] = useState(false);

  const isolated = scope === 'vpp';

  const results = useMemo(() => {
    if (isolated) return [] as TalentCandidate[];
    return TALENT_POOL.filter((candidate) => candidate.collegeId === 'dj')
      .filter((candidate) => (verifiedOnly ? candidate.coverage >= 60 : true))
      .filter((candidate) => (branch === 'All branches' ? true : candidate.branch === branch))
      .filter((candidate) => {
        if (skill === 'All skills') {
          return candidate.verifiedSkills.some((row) => row.shc >= minShc);
        }
        return candidate.verifiedSkills.some((row) => row.name === skill && row.shc >= minShc);
      })
      .sort((a, b) => b.coverage - a.coverage);
  }, [isolated, verifiedOnly, branch, skill, minShc]);

  const resetFilters = () => {
    setSkill('All skills');
    setMinShc(70);
    setVerifiedOnly(true);
    setBranch('All branches');
    notify('Filters reset to the verified-only default.', 'info');
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 13 · Recruiter"
        title="Officer-approved verified talent search"
        description="Search returns only evidence-gated, officer-approved skills with plain-language reason codes. No scraped resumes, no AI-detector scores — and no silent cross-tenant leakage."
        actions={
          <>
            <Pill tone="verified">
              <BadgeCheck size={10} /> {shortlist.length} shortlisted
            </Pill>
            <NeuButton size="sm" variant="primary" iconRight={ArrowRight} onClick={() => navigate('/recruiter/pipeline')}>
              Open pipeline
            </NeuButton>
          </>
        }
      />

      <div className="rounded-2xl px-4 py-3" style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 size={14} style={{ color: '#4F46E5' }} />
            <p className="text-[10.5px] font-bold text-ink">Tenant scope</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'dj' as const, label: 'DJSCE · grant active' },
              { id: 'vpp' as const, label: 'VPPCOE & VA · no grant' },
              { id: 'all' as const, label: 'All granted tenants' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setScope(option.id)}
                className="rounded-xl px-2.5 py-1.5 text-[10px] font-semibold"
                style={
                  scope === option.id
                    ? { backgroundColor: '#4F46E5', color: '#FFFFFF' }
                    : { backgroundColor: 'var(--surface)', color: 'var(--ink-soft)', boxShadow: 'var(--out-sm)' }
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.28fr_0.72fr]">
        <div className="space-y-4">
          <NeuCard>
            <div className="flex items-center justify-between gap-2">
              <p className="label-caps">Filters</p>
              <Filter size={13} style={{ color: '#8E8AA8' }} />
            </div>

            <div className="mt-3 space-y-3.5">
              <div>
                <label className="label-caps" htmlFor="skill-filter">
                  Skill
                </label>
                <select
                  id="skill-filter"
                  value={skill}
                  onChange={(event) => setSkill(event.target.value)}
                  className="mt-1 w-full rounded-xl px-2.5 py-2 text-[11px] font-semibold text-ink outline-none"
                  style={{ backgroundColor: 'var(--surface-alt)' }}
                >
                  <option>All skills</option>
                  {ALL_SKILLS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-caps" htmlFor="branch-filter">
                  Branch
                </label>
                <select
                  id="branch-filter"
                  value={branch}
                  onChange={(event) => setBranch(event.target.value)}
                  className="mt-1 w-full rounded-xl px-2.5 py-2 text-[11px] font-semibold text-ink outline-none"
                  style={{ backgroundColor: 'var(--surface-alt)' }}
                >
                  <option>All branches</option>
                  {BRANCHES.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>

              <NeuSlider
                label="Minimum SHC"
                value={minShc}
                min={0}
                max={100}
                step={5}
                onChange={setMinShc}
                format={(value) => `${value}%`}
                tone="#10B981"
                hint="70% is the signed-credential gate. Below that, evidence is linked but not verified."
              />

              <div className="rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <NeuToggle
                  checked={verifiedOnly}
                  onChange={setVerifiedOnly}
                  label="Verified coverage ≥ 60%"
                  description="Only candidates with broad, signed evidence."
                  size="sm"
                  tone="#10B981"
                  showStateText
                />
              </div>

              <NeuButton size="sm" full onClick={resetFilters}>
                Reset filters
              </NeuButton>
            </div>
          </NeuCard>

          <NeuCard inset>
            <div className="flex items-center gap-2">
              <Sparkles size={13} style={{ color: '#4F46E5' }} />
              <p className="text-[10.5px] font-bold text-ink">Why results are defensible</p>
            </div>
            <ul className="mt-1.5 space-y-1 text-[9px] leading-snug text-ink-soft">
              <li>• Every skill listed was officer-approved before indexing.</li>
              <li>• Reason codes cite the artefact and recency, not a score alone.</li>
              <li>• Cross-tenant rows stay invisible without a signed grant.</li>
              <li>• Contact details respect the student’s DPDP toggles.</li>
            </ul>
          </NeuCard>
        </div>

        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-ink">
              {isolated ? 0 : results.length} verified candidates
              <span className="ml-1.5 font-normal text-ink-soft">
                · {skill === 'All skills' ? 'all skills' : skill} ≥ {minShc}% · {branch}
              </span>
            </p>
            <span className="flex items-center gap-1 text-[9px] text-ink-soft">
              <Search size={10} /> query answered in 180 ms (local)
            </span>
          </div>

          {isolated ? (
            <NeuCard>
              <div className="flex flex-col items-center py-8 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: '#EF4444' }}>
                  <ShieldOff size={24} className="text-white" />
                </span>
                <h3 className="mt-3 text-[15px] font-bold text-ink">0 records · tenant isolation</h3>
                <p className="mt-1 max-w-md text-[10.5px] leading-relaxed text-ink-soft">
                  VPPCOE &amp; VA is a separate tenant. A DJSCE recruiter grant does not extend to
                  its students; the API filters by tenant_id before any skill join, so there is no
                  partial row and no leaked count. This is the isolation test from the pitch deck.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <NeuButton
                    size="sm"
                    variant={grantRequested ? 'surface' : 'primary'}
                    icon={Lock}
                    onClick={() => {
                      setGrantRequested(true);
                      notify('Data-sharing grant requested from VPPCOE T&P. Pending their approval.', 'warn');
                    }}
                  >
                    {grantRequested ? 'Grant requested · pending' : 'Request data-sharing grant'}
                  </NeuButton>
                  <NeuButton size="sm" onClick={() => setScope('dj')}>
                    Back to DJSCE
                  </NeuButton>
                </div>
                <p className="mt-3 font-mono text-[8.5px] text-ink-soft">
                  GET /v1/talent?tenant=vpp → 200 {'{'} rows: [], reason: "tenant_not_granted" {'}'}
                </p>
              </div>
            </NeuCard>
          ) : (
            <div className="space-y-3">
              {results.map((candidate) => {
                const isShortlisted = shortlist.includes(candidate.id);
                return (
                  <NeuCard key={candidate.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[12px] font-bold text-white"
                          style={{ backgroundColor: '#4F46E5' }}
                        >
                          {candidate.initials}
                        </span>
                        <div>
                          <p className="text-[13px] font-bold text-ink">{candidate.name}</p>
                          <p className="text-[10px] text-ink-soft">
                            {candidate.branch} · {candidate.year} · CGPA {candidate.cgpa}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[9px] text-ink-soft">
                            <span className="flex items-center gap-0.5">
                              <MapPin size={9} /> {candidate.location}
                            </span>
                            <span>· {candidate.availability}</span>
                            <span className="rounded px-1.5 py-0.5 font-mono text-[8px]" style={{ backgroundColor: 'var(--surface-alt)' }}>
                              {candidate.vcId}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="tabular text-[18px] font-bold" style={{ color: '#10B981' }}>
                          {candidate.coverage}%
                        </p>
                        <p className="text-[8.5px] uppercase tracking-wide text-ink-soft">coverage</p>
                        <div className="mt-1 w-24">
                          <MiniBar value={candidate.coverage} color="#10B981" height={5} />
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {candidate.verifiedSkills.map((row) => (
                        <span
                          key={row.name}
                          className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold"
                          style={{ backgroundColor: STATE_META[row.state].color, color: row.state === 'Observed' ? '#1E1B3A' : '#FFFFFF' }}
                        >
                          {row.name} {row.shc}%
                        </span>
                      ))}
                    </div>

                    <div className="mt-2.5 space-y-1">
                      {candidate.reasonCodes.map((code) => (
                        <div key={code} className="flex items-start gap-1.5">
                          <Check size={10} className="mt-0.5 shrink-0" style={{ color: '#10B981' }} />
                          <p className="text-[9.5px] leading-snug text-ink-soft">{code}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[9px] text-ink-soft">
                        Interview readiness {candidate.readiness}% · stage {candidate.stage}
                      </p>
                      <div className="flex gap-1.5">
                        <NeuButton
                          size="xs"
                          variant={isShortlisted ? 'surface' : 'primary'}
                          icon={isShortlisted ? Check : UserPlus}
                          onClick={() => {
                            toggleShortlist(candidate.id);
                            notify(
                              isShortlisted
                                ? `${candidate.name} removed from the shortlist.`
                                : `${candidate.name} shortlisted. Reason codes travel with the record.`,
                              isShortlisted ? 'warn' : 'success',
                            );
                          }}
                        >
                          {isShortlisted ? 'Shortlisted' : 'Shortlist'}
                        </NeuButton>
                        <NeuButton size="xs" iconRight={ArrowRight} onClick={() => navigate('/recruiter/pipeline')}>
                          Pipeline
                        </NeuButton>
                      </div>
                    </div>
                  </NeuCard>
                );
              })}

              {!results.length ? (
                <NeuCard>
                  <p className="py-6 text-center text-[11px] text-ink-soft">
                    No candidate clears {minShc}% in {skill === 'All skills' ? 'any skill' : skill}. Lower
                    the threshold or widen the branch filter.
                  </p>
                </NeuCard>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

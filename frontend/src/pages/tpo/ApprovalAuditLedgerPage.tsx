import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Hash,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { verifyAuditChain, type ChainCheck } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';
import { SkillStateBadge } from '../../components/ui/SkillStateBadge';

const RISK_COLOR: Record<string, string> = {
  Low: '#10B981',
  Medium: '#F59E0B',
  High: '#EF4444',
};

const ACTION_COLOR: Record<string, string> = {
  RULE_PUBLISH: '#4F46E5',
  EVIDENCE_VERIFY: '#3B82F6',
  OFFER_LOCK: '#F59E0B',
  VIVA_PASS: '#10B981',
  SHORTLIST: '#8E8AA8',
  DPDP_CONSENT: '#4F46E5',
  PARENTAL_CONSENT: '#4F46E5',
  APPROVAL_GRANT: '#10B981',
  APPROVAL_DENY: '#EF4444',
  EVIDENCE_LINK: '#3B82F6',
  APPEAL_FILED: '#F59E0B',
  OFFER_RELEASE: '#10B981',
  SCHEDULE_MOVE: '#8E8AA8',
  RULE_BLOCK: '#EF4444',
};

export default function ApprovalAuditLedgerPage() {
  const { approvals, decideApproval, auditBlocks, tamperLedger, restoreLedger, notify } =
    useAppState();
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [wave, setWave] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; brokenAt: number | null } | null>(null);

  const chain = useMemo(() => verifyAuditChain(auditBlocks), [auditBlocks]);
  const filtered = approvals.filter((item) => filter === 'all' || item.status === filter);
  const pendingCount = approvals.filter((item) => item.status === 'pending').length;

  const runVerification = async () => {
    if (verifying) return;
    const check = verifyAuditChain(auditBlocks);
    setVerifying(true);
    setResult(null);
    setWave(0);
    for (let i = 0; i < check.checks.length; i += 1) {
      // Sequential top-to-bottom wave — each block is re-hashed before the next.
      await new Promise((resolve) => window.setTimeout(resolve, 340));
      setWave(i + 1);
    }
    setResult({ ok: check.ok, brokenAt: check.brokenAt });
    setVerifying(false);
    notify(
      check.ok
        ? `Ledger verified · ${check.checks.length}/${check.checks.length} blocks valid.`
        : `Tamper detected at block #${check.brokenAt} — hash mismatch.`,
      check.ok ? 'success' : 'error',
    );
  };

  const checkFor = (index: number): ChainCheck | undefined => chain.checks[index];
  const waveChecked = (index: number) => wave > index;

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 9 · T&P officer"
        title="Human-in-the-loop approvals & audit ledger"
        description="An agent proposes; a named human approves. Every decision is appended to a SHA-256 hash chain that anyone can re-verify in the browser — including a tamper simulation you can catch live."
        actions={
          <>
            <Pill tone="observed">{pendingCount} awaiting decision</Pill>
            <Pill tone="verified">human-in-the-loop enforced</Pill>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.02fr_0.98fr]">
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">Approval queue</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">Evidence & policy decisions</h3>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--surface-alt)' }}>
              {(['pending', 'approved', 'rejected', 'all'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  className="rounded-lg px-2 py-1 text-[9px] font-bold uppercase tracking-wide"
                  style={
                    filter === option
                      ? { backgroundColor: '#4F46E5', color: '#FFFFFF' }
                      : { color: 'var(--ink-soft)' }
                  }
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 max-h-[620px] space-y-2.5 overflow-y-auto pr-1">
            <AnimatePresence initial={false}>
              {filtered.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="rounded-2xl px-3.5 py-3"
                  style={{ backgroundColor: 'var(--surface-alt)' }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white" style={{ backgroundColor: RISK_COLOR[item.risk] }}>
                          {item.risk} risk
                        </span>
                        <span className="text-[8.5px] font-bold uppercase tracking-wide text-ink-soft">
                          {item.kind}
                        </span>
                        {item.drive ? <Pill tone="brand">{item.drive}</Pill> : null}
                      </div>
                      <p className="mt-1.5 text-[12px] font-bold text-ink">
                        {item.student} · {item.skill}
                      </p>
                      <p className="text-[10px] leading-snug text-ink-soft">{item.evidence}</p>
                    </div>
                    <div className="text-right">
                      {item.shcTo > 0 ? (
                        <p className="tabular text-[12px] font-bold" style={{ color: '#10B981' }}>
                          {item.shcFrom}% → {item.shcTo}%
                        </p>
                      ) : (
                        <p className="text-[9.5px] font-bold uppercase text-ink-soft">policy</p>
                      )}
                      <p className="text-[8.5px] text-ink-soft">{item.age}</p>
                    </div>
                  </div>

                  <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-soft">{item.note}</p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[8.5px] text-ink-soft">
                      proposed by {item.submittedBy}
                    </span>
                    {item.status === 'pending' ? (
                      <div className="flex gap-1.5">
                        <NeuButton size="xs" variant="success" icon={Check} onClick={() => decideApproval(item.id, 'approved')}>
                          Approve
                        </NeuButton>
                        <NeuButton size="xs" variant="danger" icon={X} onClick={() => decideApproval(item.id, 'rejected')}>
                          Reject
                        </NeuButton>
                      </div>
                    ) : (
                      <span
                        className="rounded-full px-2 py-0.5 text-[8.5px] font-bold uppercase text-white"
                        style={{ backgroundColor: item.status === 'approved' ? '#10B981' : '#EF4444' }}
                      >
                        {item.status}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {!filtered.length ? (
              <p className="rounded-xl px-3 py-4 text-center text-[10.5px] text-ink-soft" style={{ backgroundColor: 'var(--surface-alt)' }}>
                Nothing in this bucket. Every proposal has been decided.
              </p>
            ) : null}
          </div>
        </NeuCard>

        <div className="space-y-4">
          <NeuCard>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="label-caps">Tamper-evident ledger</p>
                <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                  <Hash size={14} /> {auditBlocks.length} signed blocks
                </h3>
              </div>
              <SkillStateBadge state={chain.ok ? 'Verified' : 'Expired'} size="xs" />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <NeuButton size="sm" variant="primary" icon={ShieldCheck} onClick={runVerification} disabled={verifying}>
                {verifying ? `Verifying ${wave}/${auditBlocks.length}…` : 'Verify ledger integrity'}
              </NeuButton>
              <NeuButton size="sm" variant="danger" icon={ShieldAlert} onClick={tamperLedger} disabled={verifying}>
                Simulate DB tamper
              </NeuButton>
              <NeuButton size="sm" icon={RotateCcw} onClick={restoreLedger} disabled={verifying}>
                Restore
              </NeuButton>
            </div>

            {verifying ? (
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <motion.div
                  animate={{ width: `${(wave / auditBlocks.length) * 100}%` }}
                  className="h-2 rounded-full"
                  style={{ backgroundColor: '#10B981' }}
                />
              </div>
            ) : null}

            <div className="mt-2.5 space-y-2">
              {auditBlocks.map((block, index) => {
                const check = checkFor(index);
                const checked = waveChecked(index);
                const broken = checked && check ? !check.ok : false;
                return (
                  <motion.div
                    key={`${block.index}-${block.currHash.slice(0, 8)}`}
                    animate={
                      broken
                        ? { x: [0, -3, 3, -2, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.35 }}
                    className="rounded-xl px-2.5 py-2"
                    style={{
                      backgroundColor: 'var(--surface-alt)',
                      borderLeft: `4px solid ${
                        broken ? '#EF4444' : block.tampered ? '#F59E0B' : checked ? '#10B981' : 'var(--shadow-dark)'
                      }`,
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="tabular text-[9px] font-bold text-ink-soft">#{block.index}</span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wide text-white"
                          style={{ backgroundColor: ACTION_COLOR[block.action] ?? '#8E8AA8' }}
                        >
                          {block.action}
                        </span>
                        <span className="text-[8.5px] text-ink-soft">{block.ruleVersion}</span>
                        {block.tampered ? (
                          <span className="rounded px-1 py-0.5 text-[7.5px] font-bold uppercase text-white" style={{ backgroundColor: '#EF4444' }}>
                            edited in DB
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {checked ? (
                          check?.ok ? (
                            <CheckCircle2 size={12} style={{ color: '#10B981' }} />
                          ) : (
                            <XCircle size={12} style={{ color: '#EF4444' }} />
                          )
                        ) : verifying ? (
                          <span className="h-2.5 w-2.5 rounded-full flat-pulse" style={{ backgroundColor: '#4F46E5' }} />
                        ) : null}
                        <span className="text-[8px] text-ink-soft">{block.timestamp.slice(11, 19)}Z</span>
                      </div>
                    </div>

                    <p className="mt-1 text-[9.5px] leading-snug text-ink">{block.summary}</p>

                    <div className="mt-1.5 grid gap-0.5 font-mono text-[8px] text-ink-soft">
                      <span className="truncate">prev {block.prevHash}</span>
                      <span className="truncate" style={{ color: broken ? '#EF4444' : undefined }}>
                        curr {block.currHash}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                      <span className="text-[8px] text-ink-soft">{block.actor} · {block.tenant}</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(block.currHash);
                          notify('Block hash copied.', 'info');
                        }}
                        className="flex items-center gap-1 text-[8px] font-semibold text-ink-soft"
                      >
                        <Copy size={8} /> hash
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div
              className="mt-3 rounded-xl px-3 py-2.5"
              style={{
                backgroundColor: result ? (result.ok ? '#10B981' : '#EF4444') : 'var(--surface-alt)',
              }}
            >
              <div className="flex items-start gap-2">
                {result ? (
                  result.ok ? (
                    <ShieldCheck size={13} className="mt-0.5 shrink-0 text-white" />
                  ) : (
                    <AlertTriangle size={13} className="mt-0.5 shrink-0 text-white" />
                  )
                ) : (
                  <Lock size={13} className="mt-0.5 shrink-0" style={{ color: '#8E8AA8' }} />
                )}
                <p
                  className="text-[9.5px] leading-snug"
                  style={{ color: result ? '#FFFFFF' : 'var(--ink-soft)' }}
                >
                  {result
                    ? result.ok
                      ? `Chain valid · ${auditBlocks.length}/${auditBlocks.length} blocks re-hashed and linked. No tampering.`
                      : `Tampering detected at block #${result.brokenAt}. Rehash mismatch — the record cannot be quietly edited.`
                    : 'Press verify to re-hash every block and walk the prev-hash links top to bottom.'}
                </p>
              </div>
            </div>
          </NeuCard>

          <NeuCard inset>
            <p className="label-caps mb-1.5">How verification works</p>
            <ol className="space-y-1 text-[9.5px] leading-snug text-ink-soft">
              <li>1. Recompute SHA-256 over index · timestamp · actor · summary · rule · prev_hash.</li>
              <li>2. Compare with the stored curr_hash of the same block.</li>
              <li>3. Check every block’s prev_hash equals the previous block’s curr_hash.</li>
              <li>4. A single edited field breaks its hash and every downstream link.</li>
            </ol>
            <p className="mt-2 text-[9px] text-ink-soft">
              The ledger is append-only; approvals from the queue above extend it in real time.
            </p>
          </NeuCard>
        </div>
      </div>
    </motion.div>
  );
}

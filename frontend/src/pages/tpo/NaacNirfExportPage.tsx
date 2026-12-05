import { motion } from 'framer-motion';
import {
  Award,
  Check,
  Download,
  FileCheck2,
  FileText,
  Fingerprint,
  Printer,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import {
  INDIA_SKILLS_REPORT,
  NAAC_EVIDENCE_ROWS,
  NAAC_METRICS,
  NIRF_METRICS,
} from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import { MiniBar, NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';

export default function NaacNirfExportPage() {
  const { auditBlocks, notify, rules } = useAppState();
  const [preview, setPreview] = useState(false);
  const lastBlock = auditBlocks[auditBlocks.length - 1];

  const csv = [
    'Criterion,Value,Target,Status,Weight',
    ...NAAC_METRICS.map(
      (row) => `"${row.metric}","${row.value}","${row.target}","${row.status}",${row.weight}`,
    ),
    '',
    'NIRF parameter,Current,Previous',
    ...NIRF_METRICS.map((row) => `"${row.metric}",${row.value},${row.prev}`),
    '',
    `Ledger block,${lastBlock?.index ?? 0},${lastBlock?.currHash ?? ''}`,
    `Rule version,${rules.version},`,
  ].join('\n');

  const download = () => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'DJSCE_NAAC_5.2.1_NIRF_export.csv';
    anchor.click();
    URL.revokeObjectURL(url);
    notify('Accreditation CSV downloaded with ledger anchor.', 'success');
  };

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 12 · T&P officer"
        title="NAAC & NIRF accreditation export"
        description="Criterion 5.2.1 and the NIRF graduation-outcome parameters, generated from the same verified register recruiters use — with a hash anchor into the audit ledger."
        actions={
          <>
            <NeuButton size="sm" icon={Download} onClick={download}>
              Instant CSV
            </NeuButton>
            <NeuButton size="sm" variant="primary" icon={Printer} onClick={() => window.print()}>
              Print report
            </NeuButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Criterion 5.2.1', value: '75.0%', note: 'placement rate · met', color: '#10B981' },
          { label: 'Median package', value: '₹8.5 LPA', note: 'target ≥ ₹6.0 LPA', color: '#4F46E5' },
          { label: 'Verified coverage', value: '70%', note: 'up from 28% baseline', color: '#3B82F6' },
          { label: 'DPDP compliance', value: '100%', note: 'consent receipts on file', color: '#F59E0B' },
        ].map((stat) => (
          <NeuCard key={stat.label} className="!p-4">
            <p className="label-caps">{stat.label}</p>
            <p className="tabular mt-1.5 text-[24px] font-bold leading-none" style={{ color: stat.color }}>
              {stat.value}
            </p>
            <p className="mt-1.5 text-[10px] text-ink-soft">{stat.note}</p>
          </NeuCard>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">NAAC SSR · criterion 5</p>
              <h3 className="mt-1 text-[15px] font-bold text-ink">Student progression & outcomes</h3>
            </div>
            <Pill tone="verified">6 of 7 metrics met</Pill>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left">
              <thead>
                <tr className="text-[8.5px] uppercase tracking-wider text-ink-soft">
                  <th className="py-1.5 pr-2 font-bold">Metric</th>
                  <th className="py-1.5 font-bold">Value</th>
                  <th className="py-1.5 font-bold">Target</th>
                  <th className="py-1.5 text-right font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {NAAC_METRICS.map((row) => (
                  <tr key={row.metric} className="border-t text-[10.5px]" style={{ borderColor: 'var(--shadow-dark)' }}>
                    <td className="py-2 pr-2 text-ink">{row.metric}</td>
                    <td className="tabular py-2 font-bold text-ink">{row.value}</td>
                    <td className="tabular py-2 text-ink-soft">{row.target}</td>
                    <td className="py-2 text-right">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8px] font-bold uppercase text-white"
                        style={{ backgroundColor: row.status === 'Met' ? '#10B981' : '#EF4444' }}
                      >
                        {row.status === 'Met' ? <Check size={9} /> : <TriangleAlert size={9} />}
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
              <p className="label-caps">Benchmark · India Skills Report 2026</p>
              <div className="mt-1.5 space-y-1.5">
                {INDIA_SKILLS_REPORT.map((row) => (
                  <div key={row.cohort}>
                    <div className="flex items-center justify-between text-[9px]">
                      <span className="text-ink-soft">{row.cohort}</span>
                      <span className="tabular font-bold text-ink">{row.employable}%</span>
                    </div>
                    <MiniBar value={row.employable} color="#3B82F6" height={5} />
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
              <p className="label-caps">NIRF graduation outcome</p>
              <div className="mt-1.5 space-y-1.5">
                {NIRF_METRICS.map((row) => (
                  <div key={row.metric}>
                    <div className="flex items-center justify-between text-[9px]">
                      <span className="truncate pr-2 text-ink-soft">{row.metric.split(' · ')[0]}</span>
                      <span className="tabular font-bold text-ink">{row.value}</span>
                    </div>
                    <MiniBar
                      value={Number(row.value)}
                      color={Number(row.value) > Number(row.prev) ? '#10B981' : '#F59E0B'}
                      height={5}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </NeuCard>

        <div className="space-y-4">
          <NeuCard>
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} style={{ color: '#10B981' }} />
              <p className="text-[11px] font-bold text-ink">Evidence packet</p>
            </div>
            <div className="mt-2 space-y-1.5">
              {NAAC_EVIDENCE_ROWS.map((row) => (
                <div key={row.id} className="rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                  <p className="text-[10px] font-bold leading-tight text-ink">{row.title}</p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate text-[8.5px] text-ink-soft">{row.source}</span>
                    <span className="font-mono text-[8px] text-ink-soft">{row.hash}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2.5 rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
              <div className="flex items-center gap-1.5">
                <Fingerprint size={11} style={{ color: '#4F46E5' }} />
                <p className="text-[9px] font-bold uppercase tracking-wide text-ink-soft">
                  Ledger anchor
                </p>
              </div>
              <p className="mt-1 break-all font-mono text-[8px] leading-relaxed text-ink-soft">
                block #{lastBlock?.index} · {lastBlock?.currHash}
              </p>
            </div>
            <p className="mt-2 text-[9px] leading-snug text-ink-soft">
              Any reviewer can re-hash these blocks on screen 9 and confirm the register was not
              edited after submission.
            </p>
            <NeuButton size="sm" full className="mt-2.5" icon={FileText} onClick={() => setPreview((prev) => !prev)}>
              {preview ? 'Hide data packet preview' : 'Preview data packet'}
            </NeuButton>
          </NeuCard>

          <NeuCard inset>
            <div className="flex items-center gap-2">
              <Award size={13} style={{ color: '#F59E0B' }} />
              <p className="text-[10.5px] font-bold text-ink">Export notes</p>
            </div>
            <ul className="mt-1.5 space-y-1 text-[9.5px] leading-snug text-ink-soft">
              <li>• CSV mirrors the SSR table field-for-field.</li>
              <li>• Print layout strips navigation and neumorphic shadows.</li>
              <li>• Every row traces to a verified skill or consent record.</li>
              <li>• One gap remains: faculty AI-tooling development at 72%.</li>
            </ul>
          </NeuCard>
        </div>
      </div>

      {preview ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-5"
          style={{ backgroundColor: 'var(--surface-alt)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--shadow-dark)' }}>
            <div>
              <p className="label-caps">Preview · print-ready</p>
              <h3 className="mt-1 text-[16px] font-bold text-ink">
                Dwarkadas J. Sanghvi College of Engineering
              </h3>
              <p className="text-[10px] text-ink-soft">
                University of Mumbai · NAAC Criterion 5.2.1 &amp; NIRF GO data packet · AY 2026-27
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <FileCheck2 size={14} style={{ color: '#10B981' }} />
              <span className="text-[9px] font-bold uppercase tracking-wide text-ink-soft">
                verified packet
              </span>
            </div>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Students placed', value: '631 / 842' },
              { label: 'Median package', value: '₹8.5 LPA' },
              { label: 'Verified skills coverage', value: '70%' },
            ].map((row) => (
              <div key={row.label}>
                <p className="label-caps">{row.label}</p>
                <p className="tabular mt-1 text-[16px] font-bold text-ink">{row.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-1 text-[10px] leading-relaxed text-ink-soft">
            <p>
              <span className="font-bold text-ink">Method:</span> placement eligibility evaluated
              against rule {rules.version}; every claimed skill requires evidence and a mutation
              viva before it is counted (SHC ≥ 70%). AI-detector scores are excluded by policy.
            </p>
            <p>
              <span className="font-bold text-ink">Integrity:</span> register anchored at block #
              {lastBlock?.index} · {lastBlock?.currHash.slice(0, 24)}… on the T&amp;P hash chain.
            </p>
            <p>
              <span className="font-bold text-ink">Sign-off:</span> Dr. Anjali Mehta, T&amp;P Officer
              · ______________________ · Date {new Date().toISOString().slice(0, 10)}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <NeuButton size="sm" variant="primary" icon={Download} onClick={download}>
              Download CSV
            </NeuButton>
            <NeuButton size="sm" icon={Printer} onClick={() => window.print()}>
              Print
            </NeuButton>
          </div>
        </motion.div>
      ) : null}
    </motion.div>
  );
}

import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Mail,
  Plus,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BULK_MAIL_TEMPLATE, QUESTION_BANK_SEED } from '../../data/mockData';
import { useAppState } from '../../context/AppStateContext';
import type { MailDraft } from '../../types/sacchasathi';
import { NeuCard, Pill, SectionHeading, staggerContainer } from '../../components/ui/NeuCard';
import { NeuButton } from '../../components/ui/NeuButton';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_START_OFFSET = 4; // 1 Jan 2027 is a Friday

const TIER_COLOR: Record<string, string> = {
  'Super-Dream': '#EF4444',
  Dream: '#F59E0B',
  Regular: '#3B82F6',
};

export default function DriveOrchestratorPage() {
  const { drives, resolveClash, notify, appendAudit } = useAppState();

  const [mailText, setMailText] = useState(BULK_MAIL_TEMPLATE);
  const [parsed, setParsed] = useState<MailDraft[]>([]);
  const [sent, setSent] = useState(false);
  const [bank, setBank] = useState(QUESTION_BANK_SEED.map((row) => ({ ...row })));
  const [roundFilter, setRoundFilter] = useState('All');
  const [draft, setDraft] = useState({ prompt: '', round: 'Aptitude', topic: 'Percentages', difficulty: 'Medium' });

  const clash = drives.filter((drive) => drive.status === 'Clash');
  const days = useMemo(() => {
    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < MONTH_START_OFFSET; i += 1) cells.push({ day: null, iso: null });
    for (let day = 1; day <= 31; day += 1) {
      cells.push({ day, iso: `2027-01-${String(day).padStart(2, '0')}` });
    }
    while (cells.length % 7 !== 0) cells.push({ day: null, iso: null });
    return cells;
  }, []);

  const parseMail = () => {
    const rows = mailText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const [company = '', date = '', time = '', venue = ''] = line.split('|').map((part) => part.trim());
        const validDate = /^\d{2} [A-Za-z]{3} \d{4}$/.test(date);
        const validTime = /^\d{2}:\d{2}$/.test(time);
        const issues: string[] = [];
        if (!company) issues.push('company missing');
        if (!validDate) issues.push('date must be DD Mmm YYYY');
        if (!validTime) issues.push('time must be HH:MM');
        if (!venue) issues.push('venue missing');
        return {
          id: `mail-${index}`,
          company,
          date,
          time,
          venue,
          parsed: issues.length === 0,
          issue: issues.join(' · ') || undefined,
        } satisfies MailDraft;
      });
    setParsed(rows);
    const valid = rows.filter((row) => row.parsed).length;
    notify(`Parsed ${rows.length} rows — ${valid} valid slots.`, valid === rows.length ? 'success' : 'warn');
  };

  const sendMail = () => {
    const valid = parsed.filter((row) => row.parsed);
    if (!valid.length) {
      notify('Parse at least one valid slot before sending.', 'warn');
      return;
    }
    setSent(true);
    appendAudit({
      action: 'SHORTLIST',
      actor: 'Agent · Drive Orchestrator',
      summary: `Bulk slot mail sent to ${valid.length} drives · ${212} recipients · from placements@djsce.edu.in`,
    });
    notify(`Mail queued to 212 recipients across ${valid.length} drives (demo send).`, 'success');
  };

  const addQuestion = () => {
    if (draft.prompt.trim().length < 10) {
      notify('Add a question prompt of at least 10 characters.', 'warn');
      return;
    }
    setBank((prev) => [
      {
        id: `qb-${Date.now()}`,
        round: draft.round,
        topic: draft.topic || 'General',
        difficulty: draft.difficulty,
        prompt: draft.prompt.trim(),
        usage: 0,
      },
      ...prev,
    ]);
    setDraft({ prompt: '', round: draft.round, topic: draft.topic, difficulty: draft.difficulty });
    notify('Question added to the shared drive bank.', 'success');
  };

  const visibleBank = bank.filter((row) => roundFilter === 'All' || row.round === roundFilter);

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-5">
      <SectionHeading
        eyebrow="Screen 11 · T&P officer"
        title="Drive orchestrator"
        description="One master calendar with deterministic clash detection, a slot-parsing bulk mailer, and the shared question bank that feeds every mock drive."
        actions={
          <>
            <Pill tone={clash.length ? 'danger' : 'verified'}>
              {clash.length ? `${clash.length} clash` : 'calendar clean'}
            </Pill>
            <Pill tone="brand">{drives.length} drives scheduled</Pill>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">Master calendar · January 2027</p>
              <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                <CalendarDays size={14} /> Clash-free scheduling
              </h3>
            </div>
            <NeuButton size="sm" variant={clash.length ? 'danger' : 'surface'} icon={Wand2} onClick={resolveClash} disabled={!clash.length}>
              Auto-resolve clash
            </NeuButton>
          </div>

          {clash.length ? (
            <div className="mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: '#EF4444' }}>
              <AlertTriangle size={13} className="mt-0.5 shrink-0 text-white" />
              <p className="text-[10px] font-semibold leading-snug text-white">
                {clash[0].company} overlaps FinEdge Systems on 14 Jan, 11:00 in {clash[0].venue}. Same
                hall, same slot — resolve before the mailer goes out.
              </p>
            </div>
          ) : (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
              <Check size={12} style={{ color: '#10B981' }} />
              <p className="text-[10px] text-ink-soft">
                No overlaps. CloudScale has been moved to 15 Jan, 11:00, Seminar Hall B.
              </p>
            </div>
          )}

          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((day) => (
              <p key={day} className="pb-1 text-center text-[8.5px] font-bold uppercase tracking-wide text-ink-soft">
                {day}
              </p>
            ))}
            {days.map((cell, index) => {
              const dayDrives = cell.iso ? drives.filter((drive) => drive.isoDate === cell.iso) : [];
              const hasClash = dayDrives.length > 1;
              return (
                <div
                  key={index}
                  className="min-h-[64px] rounded-lg px-1 py-1"
                  style={{
                    backgroundColor: cell.day ? 'var(--surface-alt)' : 'transparent',
                    outline: hasClash ? '2px solid #EF4444' : 'none',
                  }}
                >
                  {cell.day ? (
                    <>
                      <p className="tabular px-0.5 text-[8.5px] font-bold text-ink-soft">{cell.day}</p>
                      <div className="mt-0.5 space-y-0.5">
                        {dayDrives.map((drive) => (
                          <div
                            key={drive.id}
                            className="truncate rounded px-1 py-0.5 text-[7px] font-bold text-white"
                            style={{ backgroundColor: TIER_COLOR[drive.tier] }}
                            title={`${drive.company} · ${drive.slot} · ${drive.venue}`}
                          >
                            {drive.company.split(' ')[0]} {drive.slot.slice(0, 5)}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-3 space-y-1.5">
            {drives.map((drive) => (
              <div key={drive.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TIER_COLOR[drive.tier] }} />
                  <span className="text-[10px] font-bold text-ink">{drive.company}</span>
                  <span className="text-[9px] text-ink-soft">
                    {drive.date} · {drive.slot} · {drive.venue}
                  </span>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[8px] font-bold uppercase"
                  style={{
                    backgroundColor: drive.status === 'Clash' ? '#EF4444' : drive.status === 'Open' ? '#10B981' : '#3B82F6',
                    color: '#FFFFFF',
                  }}
                >
                  {drive.status}
                </span>
              </div>
            ))}
          </div>
        </NeuCard>

        <NeuCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label-caps">Bulk company mailer</p>
              <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
                <Mail size={14} /> Slot parser
              </h3>
            </div>
            <Pill tone="brand">212 recipients</Pill>
          </div>
          <p className="mt-1 text-[10px] leading-snug text-ink-soft">
            Paste one drive per line: <span className="font-mono text-[9px]">Company | DD Mmm YYYY | HH:MM | Venue</span>
          </p>
          <textarea
            value={mailText}
            onChange={(event) => {
              setMailText(event.target.value);
              setParsed([]);
              setSent(false);
            }}
            rows={6}
            spellCheck={false}
            className="mt-2 w-full resize-y rounded-xl px-3 py-2 font-mono text-[9.5px] leading-relaxed text-ink outline-none"
            style={{ backgroundColor: 'var(--surface-alt)', boxShadow: 'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)' }}
            aria-label="Bulk mail slot lines"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <NeuButton size="sm" variant="primary" icon={Sparkles} onClick={parseMail}>
              Parse slots
            </NeuButton>
            <NeuButton size="sm" variant="success" icon={Send} onClick={sendMail} disabled={sent || !parsed.length}>
              {sent ? 'Sent' : 'Send mail'}
            </NeuButton>
          </div>

          <div className="mt-2.5 max-h-[170px] space-y-1.5 overflow-y-auto">
            {parsed.length ? (
              parsed.map((row) => (
                <div key={row.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5" style={{ backgroundColor: 'var(--surface-alt)' }}>
                  <div className="min-w-0">
                    <p className="truncate text-[9.5px] font-semibold text-ink">{row.company || '—'}</p>
                    <p className="text-[8px] text-ink-soft">
                      {row.date} · {row.time} · {row.venue}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded px-1.5 py-0.5 text-[7.5px] font-bold uppercase text-white"
                    style={{ backgroundColor: row.parsed ? '#10B981' : '#EF4444' }}
                  >
                    {row.parsed ? 'valid' : 'fix'}
                  </span>
                </div>
              ))
            ) : (
              <p className="rounded-lg px-2 py-2 text-[9px] text-ink-soft" style={{ backgroundColor: 'var(--surface-alt)' }}>
                Parsed rows appear here with validation. Invalid dates or times are flagged, never
                silently dropped.
              </p>
            )}
          </div>

          {sent ? (
            <div className="mt-2 rounded-lg px-2.5 py-2" style={{ backgroundColor: '#10B981' }}>
              <p className="text-[9.5px] font-bold text-white">
                Mail queued · 212 recipients · 3 bounced · sender verified
              </p>
            </div>
          ) : null}

          <div className="mt-2 rounded-lg px-2.5 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <p className="text-[8.5px] leading-relaxed text-ink-soft">
              Only students who pass the published rule receive the slot; the mailer writes a
              ledger block with the recipient count so the T&P cell can prove who was invited.
            </p>
          </div>
        </NeuCard>
      </div>

      <NeuCard>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="label-caps">Mock drive question bank</p>
            <h3 className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-ink">
              <ClipboardList size={14} /> {bank.length} questions · shared across drives
            </h3>
          </div>
          <div className="flex flex-wrap gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--surface-alt)' }}>
            {['All', 'Aptitude', 'Coding', 'Interview'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRoundFilter(option)}
                className="rounded-lg px-2 py-1 text-[9px] font-bold uppercase"
                style={roundFilter === option ? { backgroundColor: '#4F46E5', color: '#FFFFFF' } : { color: 'var(--ink-soft)' }}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="rounded-2xl px-3.5 py-3" style={{ backgroundColor: 'var(--surface-alt)' }}>
            <p className="text-[10.5px] font-bold text-ink">Add a question</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="text-[9px] font-bold uppercase text-ink-soft">
                Round
                <select
                  value={draft.round}
                  onChange={(event) => setDraft((prev) => ({ ...prev, round: event.target.value }))}
                  className="mt-1 w-full rounded-lg px-2 py-1.5 text-[10px] font-semibold text-ink outline-none"
                  style={{ backgroundColor: 'var(--surface)' }}
                >
                  {['Aptitude', 'Coding', 'Interview'].map((round) => (
                    <option key={round}>{round}</option>
                  ))}
                </select>
              </label>
              <label className="text-[9px] font-bold uppercase text-ink-soft">
                Difficulty
                <select
                  value={draft.difficulty}
                  onChange={(event) => setDraft((prev) => ({ ...prev, difficulty: event.target.value }))}
                  className="mt-1 w-full rounded-lg px-2 py-1.5 text-[10px] font-semibold text-ink outline-none"
                  style={{ backgroundColor: 'var(--surface)' }}
                >
                  {['Easy', 'Medium', 'Hard'].map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="mt-2 block text-[9px] font-bold uppercase text-ink-soft">
              Topic
              <input
                value={draft.topic}
                onChange={(event) => setDraft((prev) => ({ ...prev, topic: event.target.value }))}
                className="mt-1 w-full rounded-lg px-2 py-1.5 text-[10px] font-semibold text-ink outline-none"
                style={{ backgroundColor: 'var(--surface)' }}
              />
            </label>
            <label className="mt-2 block text-[9px] font-bold uppercase text-ink-soft">
              Prompt
              <textarea
                value={draft.prompt}
                onChange={(event) => setDraft((prev) => ({ ...prev, prompt: event.target.value }))}
                rows={3}
                placeholder="e.g. A T&P cell screens 240 students…"
                className="mt-1 w-full resize-y rounded-lg px-2 py-1.5 text-[10px] leading-snug text-ink outline-none"
                style={{ backgroundColor: 'var(--surface)' }}
              />
            </label>
            <NeuButton size="sm" variant="primary" icon={Plus} full className="mt-2" onClick={addQuestion}>
              Add to bank
            </NeuButton>
          </div>

          <div className="max-h-[300px] space-y-1.5 overflow-y-auto">
            {visibleBank.map((row) => (
              <div key={row.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl px-2.5 py-2" style={{ backgroundColor: 'var(--surface-alt)' }}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wide text-white" style={{ backgroundColor: row.round === 'Aptitude' ? '#4F46E5' : row.round === 'Coding' ? '#3B82F6' : '#10B981' }}>
                      {row.round}
                    </span>
                    <span className="text-[8px] font-semibold uppercase text-ink-soft">{row.topic}</span>
                    <span className="text-[8px] text-ink-soft">{row.difficulty}</span>
                  </div>
                  <p className="mt-1 truncate text-[10px] text-ink">{row.prompt}</p>
                </div>
                <span className="tabular shrink-0 text-[8.5px] text-ink-soft">{row.usage} uses</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[9px] text-ink-soft">
            Auto-graded coding questions run in the browser sandbox; interview prompts stay
            keyword-rubric scored.
          </p>
          <NeuButton size="xs" icon={ChevronRight} onClick={() => notify('Blueprint generated: 5 aptitude + 1 coding + 4 interview.', 'info')}>
            Generate blueprint
          </NeuButton>
        </div>
      </NeuCard>
    </motion.div>
  );
}

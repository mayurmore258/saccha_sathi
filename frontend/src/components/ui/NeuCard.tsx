import { motion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';

export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  },
};

interface NeuCardProps {
  children: ReactNode;
  className?: string;
  inset?: boolean;
  interactive?: boolean;
  padded?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export function NeuCard({
  children,
  className = '',
  inset = false,
  interactive = false,
  padded = true,
  onClick,
  ariaLabel,
}: NeuCardProps) {
  return (
    <motion.div
      variants={fadeUp}
      onClick={onClick}
      whileHover={interactive ? { y: -2 } : undefined}
      whileTap={interactive ? { scale: 0.995 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`${inset ? 'neu-in' : 'neu-out'} ${padded ? 'p-5 sm:p-6' : ''} ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actions,
  className = '',
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-4 ${className}`}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? <p className="label-caps mb-2">{eyebrow}</p> : null}
        <h1 className="text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-[26px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const TONE_COLORS: Record<string, string> = {
  brand: '#4F46E5',
  verified: '#10B981',
  evidence: '#3B82F6',
  observed: '#F59E0B',
  danger: '#EF4444',
  claimed: '#8E8AA8',
  ink: 'var(--ink)',
  soft: 'var(--ink-soft)',
};

export function Pill({
  children,
  tone = 'claimed',
  className = '',
}: {
  children: ReactNode;
  tone?: keyof typeof TONE_COLORS;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${className}`}
      style={{ color: TONE_COLORS[tone] }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: TONE_COLORS[tone] }} />
      {children}
    </span>
  );
}

export function StatBlock({
  label,
  value,
  sub,
  color = 'var(--ink)',
  align = 'left',
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  align?: 'left' | 'right';
}) {
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <p className="label-caps">{label}</p>
      <p className="tabular mt-1 text-2xl font-bold leading-none" style={{ color }}>
        {value}
      </p>
      {sub ? <p className="mt-1.5 text-[11px] leading-snug text-ink-soft">{sub}</p> : null}
    </div>
  );
}

export function MiniBar({
  label,
  value,
  max = 100,
  color = '#4F46E5',
  right,
  height = 9,
}: {
  label?: string;
  value: number;
  max?: number;
  color?: string;
  right?: ReactNode;
  height?: number;
}) {
  const width = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      {label || right ? (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
          <span className="font-semibold text-ink">{label}</span>
          <span className="tabular text-ink-soft">{right ?? `${Math.round(value)}`}</span>
        </div>
      ) : null}
      <div
        className="neu-in-sm w-full overflow-hidden"
        style={{ height, borderRadius: 999 }}
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${width}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          style={{ height, backgroundColor: color, borderRadius: 999 }}
        />
      </div>
    </div>
  );
}

export function Divider({ className = '' }: { className?: string }) {
  return <div className={`h-px w-full ${className}`} style={{ backgroundColor: 'var(--shadow-dark)' }} />;
}

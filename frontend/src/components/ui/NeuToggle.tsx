import { motion } from 'framer-motion';

interface NeuToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  tone?: string;
  showStateText?: boolean;
  id?: string;
}

export function NeuToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  tone = '#4F46E5',
  showStateText = false,
  id,
}: NeuToggleProps) {
  const width = size === 'sm' ? 46 : 56;
  const height = size === 'sm' ? 26 : 32;
  const knob = height - 8;
  const travel = width - knob - 8;

  const control = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ?? 'Toggle'}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative flex shrink-0 items-center rounded-full px-1 transition-opacity ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      }`}
      style={{
        width,
        height,
        backgroundColor: 'var(--surface-alt)',
        boxShadow:
          'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)',
      }}
    >
      <motion.span
        animate={{ x: checked ? travel : 0 }}
        transition={{ type: 'spring', stiffness: 480, damping: 30 }}
        className="flex items-center justify-center rounded-full"
        style={{
          width: knob,
          height: knob,
          backgroundColor: checked ? tone : 'var(--surface)',
          boxShadow:
            '3px 3px 6px var(--shadow-dark), -3px -3px 6px var(--shadow-light)',
        }}
      />
    </button>
  );

  if (!label && !description && !showStateText) return control;

  return (
    <div className={`flex items-start justify-between gap-4 ${disabled ? 'opacity-70' : ''}`}>
      <div className="min-w-0">
        {label ? (
          <label
            htmlFor={id}
            className={`block text-[13px] font-semibold text-ink ${disabled ? '' : 'cursor-pointer'}`}
          >
            {label}
          </label>
        ) : null}
        {description ? (
          <p className="mt-0.5 text-[11px] leading-snug text-ink-soft">{description}</p>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        {showStateText ? (
          <span
            className="tabular text-[10px] font-bold uppercase tracking-wide"
            style={{ color: checked ? tone : 'var(--ink-soft)' }}
          >
            {checked ? 'On' : 'Off'}
          </span>
        ) : null}
        {control}
      </div>
    </div>
  );
}

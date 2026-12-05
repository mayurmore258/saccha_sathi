interface NeuSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  hint?: string;
  tone?: string;
  disabled?: boolean;
  leftLabel?: string;
  rightLabel?: string;
  id?: string;
}

export function NeuSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  hint,
  tone = '#4F46E5',
  disabled = false,
  leftLabel,
  rightLabel,
  id,
}: NeuSliderProps) {
  const display = format ? format(value) : String(value);
  return (
    <div className={disabled ? 'opacity-60' : ''}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-[12px] font-semibold leading-tight text-ink"
        >
          {label}
        </label>
        <span
          className="neu-in-sm tabular shrink-0 px-2 py-1 text-[11px] font-bold"
          style={{ color: tone, borderRadius: 8 }}
        >
          {display}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="neu-range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        aria-valuetext={display}
        style={{ ['--thumb-color' as string]: tone }}
      />
      {leftLabel || rightLabel ? (
        <div className="mt-0.5 flex justify-between text-[10px] text-ink-soft">
          <span>{leftLabel}</span>
          <span>{rightLabel}</span>
        </div>
      ) : null}
      {hint ? <p className="mt-1 text-[10.5px] leading-snug text-ink-soft">{hint}</p> : null}
    </div>
  );
}

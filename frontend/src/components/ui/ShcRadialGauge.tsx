import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { SkillState } from '../../types/sacchasathi';
import { STATE_META } from '../../data/mockData';

interface ShcRadialGaugeProps {
  value: number;
  state: SkillState;
  size?: number;
  thickness?: number;
  caption?: string;
  showTicks?: boolean;
}

export function ShcRadialGauge({
  value,
  state,
  size = 148,
  thickness = 12,
  caption = 'Saccha Hybrid Confidence',
  showTicks = true,
}: ShcRadialGaugeProps) {
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0);
  const color = STATE_META[state].color;

  useEffect(() => {
    const from = displayRef.current;
    const target = Math.max(0, Math.min(100, value));
    const start = performance.now();
    const duration = 850;
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      displayRef.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const radius = (size - thickness) / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, value)) / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          {showTicks
            ? Array.from({ length: 40 }).map((_, i) => {
                const angle = (i / 40) * Math.PI * 2;
                const inner = radius - thickness / 2 - 4;
                const outer = inner - (i % 10 === 0 ? 5 : 2.5);
                return (
                  <line
                    key={i}
                    x1={size / 2 + Math.cos(angle) * inner}
                    y1={size / 2 + Math.sin(angle) * inner}
                    x2={size / 2 + Math.cos(angle) * outer}
                    y2={size / 2 + Math.sin(angle) * outer}
                    stroke="var(--ink-soft)"
                    strokeWidth={i % 10 === 0 ? 1.6 : 0.8}
                    opacity={0.35}
                  />
                );
              })
            : null}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--surface-alt)"
            strokeWidth={thickness}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ type: 'spring', stiffness: 60, damping: 18 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular text-[26px] font-bold leading-none" style={{ color }}>
            {Math.round(display)}
            <span className="text-[13px] font-semibold">%</span>
          </span>
          <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-ink-soft">
            SHC
          </span>
        </div>
      </div>
      <p className="mt-3 text-center text-[11px] leading-snug text-ink-soft">{caption}</p>
    </div>
  );
}

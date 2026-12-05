import { motion } from 'framer-motion';
import type { SkillState } from '../../types/sacchasathi';
import { STATE_META } from '../../data/mockData';

interface SkillStateBadgeProps {
  state: SkillState;
  size?: 'xs' | 'sm';
  withDot?: boolean;
  pulse?: boolean;
}

const DARK_TEXT_STATES: SkillState[] = ['Observed'];

export function SkillStateBadge({
  state,
  size = 'sm',
  withDot = true,
  pulse = false,
}: SkillStateBadgeProps) {
  const meta = STATE_META[state];
  const textColor = DARK_TEXT_STATES.includes(state) ? '#1E1B3A' : '#FFFFFF';

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 26 }}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-bold uppercase tracking-wide ${
        size === 'xs' ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[9.5px]'
      }`}
      style={{ backgroundColor: meta.color, color: textColor }}
      title={meta.description}
    >
      {withDot ? (
        <span
          className={`h-1.5 w-1.5 rounded-full ${pulse ? 'flat-pulse' : ''}`}
          style={{ backgroundColor: textColor, opacity: 0.9 }}
        />
      ) : null}
      {state}
      {state === 'Verified' ? <span aria-hidden="true">· VC</span> : null}
    </motion.span>
  );
}

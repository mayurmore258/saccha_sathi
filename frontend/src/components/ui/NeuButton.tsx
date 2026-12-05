import { motion, type MotionStyle } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'surface' | 'primary' | 'danger' | 'success' | 'ghost';
type Size = 'xs' | 'sm' | 'md' | 'lg';

interface NeuButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onAnimationStart' | 'onDragStart' | 'onDragEnd' | 'onDrag'> {
  children?: ReactNode;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  full?: boolean;
  active?: boolean;
}

const SIZES: Record<Size, string> = {
  xs: 'px-3 py-1.5 text-[11px] gap-1.5 rounded-xl',
  sm: 'px-3.5 py-2 text-xs gap-1.5 rounded-xl',
  md: 'px-4 py-2.5 text-[13px] gap-2 rounded-[14px]',
  lg: 'px-5 py-3 text-sm gap-2 rounded-2xl',
};

const SURFACE_RAISED = '4px 4px 10px var(--shadow-dark), -4px -4px 10px var(--shadow-light)';
const SURFACE_PRESSED =
  'inset 3px 3px 7px var(--shadow-dark), inset -3px -3px 7px var(--shadow-light)';

const VARIANTS: Record<
  Variant,
  { className: string; style: React.CSSProperties; raised: string; pressed: string }
> = {
  surface: {
    className: 'text-ink',
    style: { backgroundColor: 'var(--surface)' },
    raised: SURFACE_RAISED,
    pressed: SURFACE_PRESSED,
  },
  primary: {
    className: 'text-white font-semibold',
    style: { backgroundColor: '#4F46E5' },
    raised: '4px 4px 10px var(--shadow-dark), -4px -4px 10px var(--shadow-light)',
    pressed: 'inset 3px 3px 7px #3730a3, inset -3px -3px 7px #6a63f0',
  },
  danger: {
    className: 'text-white font-semibold',
    style: { backgroundColor: '#EF4444' },
    raised: '4px 4px 10px var(--shadow-dark), -4px -4px 10px var(--shadow-light)',
    pressed: 'inset 3px 3px 7px #b91c1c, inset -3px -3px 7px #f87171',
  },
  success: {
    className: 'text-white font-semibold',
    style: { backgroundColor: '#10B981' },
    raised: '4px 4px 10px var(--shadow-dark), -4px -4px 10px var(--shadow-light)',
    pressed: 'inset 3px 3px 7px #047857, inset -3px -3px 7px #34d399',
  },
  ghost: {
    className: 'text-ink-soft font-medium',
    style: { backgroundColor: 'transparent' },
    raised: '0 0 0 rgba(0,0,0,0), 0 0 0 rgba(0,0,0,0)',
    pressed: '0 0 0 rgba(0,0,0,0), 0 0 0 rgba(0,0,0,0)',
  },
};

export function NeuButton({
  children,
  variant = 'surface',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  full = false,
  active = false,
  className = '',
  disabled,
  style,
  ...rest
}: NeuButtonProps) {
  const theme = VARIANTS[variant];
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      className={`inline-flex select-none items-center justify-center font-medium transition-colors ${
        SIZES[size]
      } ${theme.className} ${full ? 'w-full' : ''} ${
        disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
      } ${className}`}
      style={
        {
          ...theme.style,
          boxShadow: active ? theme.pressed : theme.raised,
          outline: active ? '2px solid #4F46E5' : undefined,
          outlineOffset: active ? 2 : undefined,
          ...style,
        } as MotionStyle
      }
      {...rest}
    >
      {Icon ? <Icon size={size === 'xs' ? 13 : size === 'sm' ? 14 : 15} strokeWidth={2.2} /> : null}
      {children}
      {IconRight ? <IconRight size={14} strokeWidth={2.2} /> : null}
    </motion.button>
  );
}

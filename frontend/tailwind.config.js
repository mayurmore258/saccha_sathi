/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: 'var(--surface)',
        'surface-alt': 'var(--surface-alt)',
        ink: 'var(--ink)',
        'ink-soft': 'var(--ink-soft)',
        brand: '#4F46E5',
        'brand-deep': '#4338CA',
        verified: '#10B981',
        evidence: '#3B82F6',
        observed: '#F59E0B',
        danger: '#EF4444',
        claimed: '#8E8AA8',
      },
      fontFamily: {
        sans: [
          'Inter',
          'Segoe UI',
          'system-ui',
          '-apple-system',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: {
        neu: '22px',
        'neu-sm': '14px',
      },
      boxShadow: {
        'neu-sm-flat': '4px 4px 10px var(--shadow-dark), -4px -4px 10px var(--shadow-light)',
      },
      transitionTimingFunction: {
        tactile: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

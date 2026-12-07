/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#02040a',
          900: '#050914',
          800: '#0a1226',
          700: '#101d3b',
        },
        cosmos: {
          cyan: '#38bdf8',
          electric: '#3b82f6',
          purple: '#a855f7',
          violet: '#7c3aed',
          magenta: '#ec4899',
          solar: '#f97316',
          gold: '#fbbf24',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 28px rgba(56, 189, 248, 0.28)',
        'glow-purple': '0 0 28px rgba(168, 85, 247, 0.3)',
        'glow-solar': '0 0 36px rgba(249, 115, 22, 0.35)',
      },
    },
  },
  plugins: [],
};

import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['var(--font-mono)', 'JetBrains Mono', 'monospace'],
        sans: ['var(--font-sans)', 'DM Sans', 'sans-serif'],
      },
      colors: {
        bg: {
          base:    '#0A0A0B',
          surface: '#111113',
          raised:  '#18181B',
          overlay: '#1F1F23',
          border:  '#2A2A2F',
        },
        brand: {
          DEFAULT: '#00E5A0',
          dim:     '#00B87A',
          glow:    'rgba(0,229,160,0.15)',
        },
        hot:  { DEFAULT: '#FF4D4D', dim: '#CC3333', glow: 'rgba(255,77,77,0.15)' },
        warm: { DEFAULT: '#FF9500', dim: '#CC7700', glow: 'rgba(255,149,0,0.12)' },
        cold: { DEFAULT: '#4D9EFF', dim: '#2266CC', glow: 'rgba(77,158,255,0.12)' },
        ink:  { primary: '#F0F0F2', secondary: '#9090A0', muted: '#505060' },
      },
      backgroundImage: {
        'grid-fine': `linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)`,
      },
      backgroundSize: {
        'grid-fine': '24px 24px',
      },
      animation: {
        'pulse-brand': 'pulse-brand 2s ease-in-out infinite',
        'slide-in':    'slide-in 0.3s ease-out',
        'fade-up':     'fade-up 0.4s ease-out',
      },
      keyframes: {
        'pulse-brand': {
          '0%,100%': { opacity: '1' },
          '50%':     { opacity: '0.5' },
        },
        'slide-in': {
          from: { transform: 'translateX(-8px)', opacity: '0' },
          to:   { transform: 'translateX(0)',    opacity: '1' },
        },
        'fade-up': {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to:   { transform: 'translateY(0)',   opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}

export default config

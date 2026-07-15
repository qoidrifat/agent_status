import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Foundation Colors
        'deep-space': '#0B0F14' ,
        'bg-deep': '#060a13',
        'bg-surface': '#0c1220',
        'bg-panel': 'rgba(14, 22, 40, 0.55)',
        'midnight': '#111827',
        'slate-dark': '#161F2B',
        'slate-card': '#182231',

        // Borders
        'border-subtle': '#263244',
        'border-muted': '#1E293B',
        'border-glass': 'rgba(255, 255, 255, 0.07)',
        'border-glass-strong': 'rgba(255, 255, 255, 0.12)',

        // Text Hierarchy
        'text-primary': '#F8FAFC',
        'text-secondary': '#CBD5E1',
        'text-muted': '#94A3B8',
        'text-disabled': '#64748B',

        // Accent System
        'accent-primary': '#5EEAD4',
        'accent-hover': '#2DD4BF',
        'accent-subtle': '#14B8A6',
        'accent-purple': '#A78BFA',
        'accent-blue': '#60A5FA',

        // Semantic Colors
        success: {
          DEFAULT: '#10B981',
          bg: '#064E3B',
          light: '#34D399',
          dark: '#059669',
        },
        warning: {
          DEFAULT: '#F59E0B',
          bg: '#78350F',
          light: '#FBBF24',
          dark: '#D97706',
        },
        danger: {
          DEFAULT: '#EF4444',
          bg: '#7F1D1D',
          light: '#F87171',
          dark: '#DC2626',
        },
        info: {
          DEFAULT: '#38BDF8',
          bg: '#0C4A6E',
          light: '#7DD3FC',
          dark: '#0284C7',
        },

        // Shadcn UI compatibility
        border: 'rgb(var(--border))',
        input: 'rgb(var(--input))',
        ring: 'rgb(var(--ring))',
        background: 'rgb(var(--background))',
        foreground: 'rgb(var(--foreground))',
        primary: {
          DEFAULT: 'rgb(var(--primary))',
          foreground: 'rgb(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'rgb(var(--secondary))',
          foreground: 'rgb(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'rgb(var(--destructive))',
          foreground: 'rgb(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'rgb(var(--muted))',
          foreground: 'rgb(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent))',
          foreground: 'rgb(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'rgb(var(--popover))',
          foreground: 'rgb(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'rgb(var(--card))',
          foreground: 'rgb(var(--card-foreground))',
        },
      },

      // Backdrop Blur
      backdropBlur: {
        'glass': '24px',
        'glass-lg': '32px',
      },

      // Box Shadows (glassmorphism)
      boxShadow: {
        'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
        'DEFAULT': '0 1px 3px 0 rgba(0, 0, 0, 0.4), 0 1px 2px -1px rgba(0, 0, 0, 0.4)',
        'md': '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.4)',
        'lg': '0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -4px rgba(0, 0, 0, 0.4)',
        'xl': '0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.4)',
        'glass': '0 4px 30px rgba(0,0,0,0.3), 0 1px 0 rgba(255,255,255,0.04) inset',
        'glow': '0 0 40px rgba(94, 234, 212, 0.1)',
        'glow-accent': '0 0 20px rgba(94, 234, 212, 0.08)',
        'inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.3)',
        'none': 'none',
      },

      // Border Radius
      borderRadius: {
        'none': '0',
        'sm': '0.375rem',
        'DEFAULT': '0.5rem',
        'md': '0.625rem',
        'lg': '0.75rem',
        'xl': '1rem',
        '2xl': '1.5rem',
        'full': '9999px',
      },

      // Animation & Transitions
      transitionDuration: {
        'fast': '150ms',
        'base': '200ms',
        '250': '250ms',
        'slow': '300ms',
        'slower': '500ms',
      },

      transitionTimingFunction: {
        'ease-in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'ease-out': 'cubic-bezier(0, 0, 0.2, 1)',
        'ease-in': 'cubic-bezier(0.4, 0, 1, 1)',
        'smooth': 'cubic-bezier(0.4, 0, 0.6, 1)',
      },

      // Responsive Breakpoints
      screens: {
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1536px',
        '3xl': '1920px',
      },

      // Keyframes
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', translate: '0 8px' },
          '100%': { opacity: '1', translate: '0 0' },
        },
        'fade-out': {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        'slide-in-from-top': {
          '0%': { translate: '0 -10px', opacity: '0' },
          '100%': { translate: '0 0', opacity: '1' },
        },
        'slide-in-from-bottom': {
          '0%': { translate: '0 10px', opacity: '0' },
          '100%': { translate: '0 0', opacity: '1' },
        },
        'pulse-subtle': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(0,230,200,0.08)' },
          '50%': { boxShadow: '0 0 40px rgba(0,230,200,0.15)' },
        },
      },

      animation: {
        'fade-in': 'fade-in 0.4s ease both',
        'fade-out': 'fade-out 200ms ease-in',
        'slide-in-top': 'slide-in-from-top 300ms ease-out',
        'slide-in-bottom': 'slide-in-from-bottom 300ms ease-out',
        'pulse-subtle': 'pulse-subtle 2s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
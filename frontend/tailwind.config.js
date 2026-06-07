module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        'hydro-blue': {
          50: '#F0F9FF',
          500: '#0EA5E9',
          700: '#0369A1',
          900: '#0C4A6E',
        },
        'eco-green': {
          500: '#10B981',
          700: '#047857',
        },
        'slate': {
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        'gray-bg': '#F8FAFC',
        'border-light': '#E2E8F0',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'flow': 'flow 20s linear infinite',
        'glow': 'glow 2s ease-in-out infinite',
      },
      keyframes: {
        flow: {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
        glow: {
          '0%, 100%': { opacity: 0.5 },
          '50%': { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
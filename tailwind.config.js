/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#0b0d10', 900: '#12151a', 800: '#1a1e25', 700: '#252a33', 600: '#343b47' },
        pulse: { DEFAULT: '#c6f432', dim: '#9cc41f', soft: 'rgba(198,244,50,0.14)' },
        injury: '#ef4444',
        gene: '#f59e0b',
        priority: '#22c55e',
      },
      minHeight: { tap: '3.5rem' },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

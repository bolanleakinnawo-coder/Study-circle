/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        navy: { DEFAULT: '#0F1E3D', 700: '#1C3363', 300: '#B9C6E4' },
        ink: { DEFAULT: '#0F1E3D', soft: '#44506E', muted: '#5B6785', faint: '#6B7591' },
        brand: { DEFAULT: '#2F5FD0', dark: '#1E3F94', soft: '#EAF0FD', ring: '#A9C2F5' },
        done: { DEFAULT: '#16A34A', dark: '#0E5A2B', soft: '#DCF3E4', bg: '#E9F8EF', line: '#A8DDBB' },
        page: '#F5F7FB',
        line: '#E6EBF3',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,30,61,.06), 0 4px 14px rgba(15,30,61,.05)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0B2545',
          navyLight: '#133A63',
          cyan: '#0284C7',
          sky: '#0EA5E9',
          amber: '#F59E0B',
          amberDark: '#D97706',
          surface: '#F8FAFC',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Cairo', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Cairo', 'system-ui', 'sans-serif'],
        arabic: ['Cairo', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(11, 37, 69, 0.12)',
        card: '0 4px 20px -6px rgba(11, 37, 69, 0.08)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        aeris: {
          navy: '#0B1419',
          charcoal: '#141E23',
          slate: '#243138',
          amber: '#F2B879',
          sky: '#82C9E8',
          cyan: '#78DCEB',
          text: '#F4F6F7',
          secondary: '#AAB5BA',
          muted: '#74848B',
        },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        mm: {
          primary: '#1F5127',
          'primary-hover': '#163D1C',
          leaf: '#79AD44',
          'leaf-soft': '#ECF5E1',
          saffron: '#F4942B',
          'saffron-dark': '#B85A08',
          'saffron-soft': '#FFF1DF',
          marigold: '#FAB93E',
          water: '#51B0D0',
          'water-dark': '#1A6A85',
          'water-soft': '#E6F5FA',
          soil: '#6D4934',
          ink: '#261C15',
          muted: '#5A4A3E',
          bg: '#FAF7F0',
          card: '#FFFFFF',
          border: '#E5DCCD',
        },
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          '"Noto Sans Devanagari"',
          '"Noto Sans"',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

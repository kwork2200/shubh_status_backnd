/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#681A35',
        deep: '#2E0A12',
        cream: '#FFF8F0',
        card: '#FFFFFF',
        border: '#EBD7C3',
        saffron: '#FFAE38',
        gold: '#FFD982',
        link: '#992C45',
        peach: '#FDE6D0',
        ink: '#301923',
        muted: '#70545A',
        success: '#1F7A3A',
        danger: '#9B1C1C',
      },
      fontFamily: {
        heading: ['"Manrope Variable"', 'sans-serif'],
        body: ['"Manrope Variable"', '"Noto Sans Devanagari"', 'sans-serif'],
      },
      borderRadius: { card: '20px' },
    },
  },
  plugins: [],
};

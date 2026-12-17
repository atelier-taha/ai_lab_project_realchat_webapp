/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: '#FAF6F0',
        charcoal: '#1C1917',
        coral: '#FF7A59',
        amberwarm: '#FFB547',
        sage: '#4CAF82',
        ink: '#2D2A26',
      },
    },
  },
  plugins: [],
};

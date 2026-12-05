/** @type {import('tailwindcss').Config} */
const tokens = require('./src/theme/tokens.json');

module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: tokens.colors,
        canvas: tokens.colors.canvas,
        surface: tokens.colors.surface,
      },
    },
  },
  plugins: [],
};
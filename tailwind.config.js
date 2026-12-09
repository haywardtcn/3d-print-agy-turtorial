/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAFAFA',
        ink: '#111111',
        graphite: '#404040',
        rail: '#555555',
        gridline: '#E8E8E8',
      },
      fontFamily: {
        display: ['"Monoton"', '"Noto Sans TC"', 'ui-monospace', 'monospace'],
        mono: ['"IBM Plex Mono"', '"Noto Sans TC"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

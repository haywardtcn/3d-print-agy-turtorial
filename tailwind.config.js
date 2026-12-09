/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAFAFA',
        sheet: '#FFFFFF',
        ink: '#111111',
        graphite: '#6E6E6E',
        pencil: '#8C8C8C',
        hairline: '#D9D9D9',
        faint: '#ECECEC',
      },
      fontFamily: {
        display: ['"Monoton"', 'cursive'],
        mono: ['"IBM Plex Mono"', '"Noto Sans TC"', 'monospace'],
        tc: ['"Noto Sans TC"', '"IBM Plex Mono"', 'sans-serif'],
      },
      borderRadius: {
        none: '0px',
        DEFAULT: '0px',
      },
    },
  },
  plugins: [],
};

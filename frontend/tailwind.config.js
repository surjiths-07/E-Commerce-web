/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  corePlugins: {
    preflight: false,
    container: false,
  },
  theme: {
    extend: {
      colors: {
        plum: {
          DEFAULT: '#4B3049',
          muted: '#795376',
        },
        mauve: {
          DEFAULT: '#B08EAD',
          soft: '#E4D3DF',
          tint: '#F4EDF2',
          sidebar: '#fbf9ff',
        },
      },
      fontFamily: {
        sans: ['Rubik', 'sans-serif'],
        heading: ['Poppins', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

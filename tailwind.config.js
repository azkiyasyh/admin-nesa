/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#1E3B2F',
          dark: '#12241D',
          light: '#2A4F3F',
          50: '#F0F5F2',
          100: '#DCE7E1',
          200: '#BCD1C5',
          300: '#94B4A2',
          400: '#649079',
          500: '#1E3B2F',
          600: '#183127',
          700: '#13261F',
          800: '#0E1C17',
          900: '#09120F',
        },
        sage: {
          DEFAULT: '#7F8C6A',
          light: '#A4B08F',
          soft: '#EAF0E4',
          dark: '#586348',
        },
        sand: {
          DEFAULT: '#C8B48A',
          light: '#E7DFCE',
          dark: '#9A8456',
        },
        cream: {
          DEFAULT: '#F5F0E6',
          dark: '#EAE3D2',
          card: '#FBF8F3',
        },
      },
    },
  },
  plugins: [],
}

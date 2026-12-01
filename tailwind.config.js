/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#065F46',
          hover: '#064E3B',
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#15803D',
          500: '#065F46',
          600: '#065F46',
          700: '#064E3B',
          800: '#064E3B',
          900: '#064E3B',
          950: '#022C22',
        },
        emerald: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#15803D',
          500: '#065F46',
          600: '#065F46',
          700: '#064E3B',
          800: '#064E3B',
          900: '#064E3B',
          950: '#022C22',
        },
        brand: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#15803D',
          500: '#065F46',
          600: '#065F46',
          700: '#064E3B',
          800: '#065F46',
          900: '#064E3B',
          950: '#022C22',
        },
        surface: '#FFFFFF',
        background: '#F8FAFC',
        textPrimary: '#0F172A',
        textMuted: '#475569',
        danger: '#B91C1C',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}


/**
 * Token TemuUsaha Design System v2.0.
 *
 * Skala Tailwind bawaan (slate, emerald, red, rose, amber) sengaja dipetakan ulang
 * ke token DS supaya class lama otomatis memakai warna resmi:
 * - slate   -> netral bernuansa hijau (Text Primary/Secondary/Muted, Border, Surface Soft, Canvas)
 * - emerald -> Mint Tint, Brand Mint, Brand Teal, Deep Green
 * - red/rose-> Danger (#B42318 di atas #FEF0EE)
 * - amber   -> Warning (#92400E di atas #FEF3C7)
 * Komponen baru sebaiknya memakai nama token semantik (brand, mint-tint, ink, line, dst).
 */

const neutral = {
  50: '#F7FAF9', // Surface Soft
  100: '#EEF2F1', // Page Canvas
  200: '#D7E0DD', // Border
  300: '#C2CFCA',
  400: '#9AABA5',
  500: '#7A8C86', // Text Muted
  600: '#4B5F59', // Text Secondary
  700: '#344A44',
  800: '#1F3A33',
  900: '#0F2A24', // Text Primary
  950: '#0A1F1A'
};

const green = {
  50: '#E3F1EC', // Mint Tint
  100: '#D2E9E0',
  200: '#8BCDB6', // Brand Mint
  300: '#8BCDB6',
  400: '#42A08A', // Brand Teal
  500: '#065F46',
  600: '#065F46', // Brand Deep Green
  700: '#044E3B', // Deep Green Hover
  800: '#065F46',
  900: '#065F46',
  950: '#033D2D'
};

const danger = {
  50: '#FEF0EE',
  100: '#FDE3DF',
  200: '#F6C3BC',
  300: '#EC9A8F',
  400: '#D65A4B',
  500: '#B42318',
  600: '#B42318',
  700: '#B42318',
  800: '#912018',
  900: '#7A1B14',
  950: '#55130E'
};

const warning = {
  50: '#FEF3C7',
  100: '#FEF3C7',
  200: '#F9DF8F',
  300: '#F2C75C',
  400: '#D99A2B',
  500: '#B4691A',
  600: '#92400E',
  700: '#92400E',
  800: '#92400E',
  900: '#7A350C',
  950: '#5C2809'
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: neutral,
        emerald: green,
        primary: { ...green, DEFAULT: '#065F46', hover: '#044E3B' },
        red: danger,
        rose: danger,
        amber: warning,
        yellow: warning,
        brand: { DEFAULT: '#065F46', hover: '#044E3B', teal: '#42A08A', mint: '#8BCDB6', tint: '#E3F1EC' },
        teal: { DEFAULT: '#42A08A' },
        mint: { DEFAULT: '#8BCDB6', tint: '#E3F1EC' },
        spark: '#FBBF24',
        canvas: '#EEF2F1',
        surface: { DEFAULT: '#FFFFFF', soft: '#F7FAF9' },
        line: '#D7E0DD',
        ink: { DEFAULT: '#0F2A24', 2: '#4B5F59', 3: '#7A8C86' },
        warning: { DEFAULT: '#92400E', bg: '#FEF3C7' },
        danger: { DEFAULT: '#B42318', bg: '#FEF0EE' },
        overlay: '#0F2A24',
        background: '#EEF2F1',
        textPrimary: '#0F2A24',
        textMuted: '#7A8C86'
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
        heading: ['Poppins', 'sans-serif'],
      },
      fontSize: {
        // Skala DS v2: Micro 12, Small 14, Body 16, H3 20, H2 28, H1 40, Display 56.
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['14px', { lineHeight: '22px' }],
        base: ['16px', { lineHeight: '26px' }],
        lg: ['20px', { lineHeight: '28px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '2xl': ['28px', { lineHeight: '36px' }],
        '3xl': ['28px', { lineHeight: '36px' }],
        '4xl': ['40px', { lineHeight: '48px' }],
        '5xl': ['56px', { lineHeight: '64px', letterSpacing: '-0.02em' }],
        '6xl': ['56px', { lineHeight: '64px', letterSpacing: '-0.02em' }],
        micro: ['12px', { lineHeight: '16px', letterSpacing: '0.04em' }],
        small: ['14px', { lineHeight: '22px' }],
        body: ['16px', { lineHeight: '26px' }],
        h3: ['20px', { lineHeight: '28px' }],
        h2: ['28px', { lineHeight: '36px' }],
        h1: ['40px', { lineHeight: '48px' }],
        display: ['56px', { lineHeight: '64px', letterSpacing: '-0.02em' }]
      },
      fontWeight: {
        // DS memakai 400, 500, dan 600 saja.
        bold: '600',
        extrabold: '600',
        black: '600'
      },
      borderRadius: {
        lg: '10px', // tombol & input
        xl: '10px',
        '2xl': '16px', // kartu
        '3xl': '20px', // kartu besar & modal
        control: '10px',
        card: '16px',
        modal: '20px'
      },
      boxShadow: {
        // Kartu dan navbar tanpa bayangan. Hanya modal, popover, dropdown, dan toast.
        sm: 'none',
        DEFAULT: 'none',
        md: 'none',
        lg: '0 8px 32px rgba(15, 42, 36, 0.08)',
        xl: '0 8px 32px rgba(15, 42, 36, 0.08)',
        '2xl': '0 8px 32px rgba(15, 42, 36, 0.08)',
        overlay: '0 8px 32px rgba(15, 42, 36, 0.08)'
      },
      maxWidth: {
        content: '1200px'
      },
      ringColor: {
        DEFAULT: '#42A08A'
      }
    },
  },
  plugins: [],
}

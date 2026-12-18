import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import forms from '@tailwindcss/forms'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    resolve(__dirname, './popup.html'),
    resolve(__dirname, './sidepanel.html'),
    resolve(__dirname, './src/**/*.{vue,js,ts,jsx,tsx}'),
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563eb',
          '50': '#eff6ff',
          '100': '#dbeafe',
          '200': '#bfdbfe',
          '300': '#93c5fd',
          '400': '#60a5fa',
          '500': '#3b82f6',
          '600': '#2563eb',
          '700': '#1d4ed8',
          '800': '#1e40af',
          '900': '#1e3a8a',
          '950': '#172554',
        },
        'background-light': '#f6f8f7',
        'background-dark': '#10172a',
      },
      fontFamily: {
        display: ['Inter', 'sans-serif'],
        arabic: ['Amiri', 'Traditional Arabic', 'serif'],
      },
    },
  },
  plugins: [forms],
}

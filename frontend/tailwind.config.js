/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070D1E',
          900: '#0B132B',
          800: '#152244',
          700: '#1E2F5D',
          600: '#2A407A',
        },
        culinary: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
        },
        warm: {
          50: '#FAF9F6',
          100: '#F5F2EB',
          200: '#EAE5D9',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(11, 19, 43, 0.05)',
        'soft-md': '0 8px 30px -4px rgba(11, 19, 43, 0.08)',
        'soft-lg': '0 20px 40px -6px rgba(11, 19, 43, 0.12)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
      }
    },
  },
  plugins: [],
}

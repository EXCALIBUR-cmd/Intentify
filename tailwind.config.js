/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'sans-serif']
      },
      boxShadow: {
        soft: '0 12px 50px -20px rgba(8, 12, 30, 0.65)',
        focus: '0 0 0 1px rgba(163, 230, 53, 0.45), 0 0 0 6px rgba(163, 230, 53, 0.14)'
      },
      colors: {
        slateDeep: '#080B14',
        ink: '#DDE3F0',
        accent: '#A3E635'
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.45' },
          '50%': { opacity: '1' }
        }
      },
      animation: {
        fadeUp: 'fadeUp 0.35s ease-out forwards',
        pulseSoft: 'pulseSoft 1.5s ease-in-out infinite'
      }
    }
  },
  plugins: []
};

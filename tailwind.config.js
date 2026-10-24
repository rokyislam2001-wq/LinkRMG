/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rmg: {
          50: '#f2f8f5',
          100: '#e1f0e9',
          200: '#c5e2d5',
          300: '#9bceb9',
          400: '#6cb497',
          500: '#46997b',
          600: '#347b63',
          700: '#2a6350',
          800: '#176b50', // Forest Green Secondary
          900: '#123b2e', // Forest Green Primary
          950: '#092119', // Deep Charcoal Green
        },
        lime: {
          accent: '#c9ef75',
          soft: '#e7f9be',
        },
        surface: {
          muted: '#f6f8f6',
          card: '#ffffff',
          border: '#e2eae5',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 2px 10px rgba(18, 59, 46, 0.05)',
        'card': '0 4px 20px rgba(18, 59, 46, 0.08)',
        'card-hover': '0 12px 30px rgba(18, 59, 46, 0.12)',
      }
    },
  },
  plugins: [],
}

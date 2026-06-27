/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0a0b14',
          card: '#141528',
          border: 'rgba(99, 102, 241, 0.2)',
          borderBright: 'rgba(99, 102, 241, 0.5)',
          text: '#f1f5f9',
          muted: '#94a3b8'
        }
      },
      backgroundImage: {
        'grad-primary': 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        'grad-cyan': 'linear-gradient(135deg, #06b6d4, #6366f1)',
        'grad-success': 'linear-gradient(135deg, #10b981, #06b6d4)',
        'grad-danger': 'linear-gradient(135deg, #f43f5e, #8b5cf6)',
      }
    },
  },
  plugins: [],
}

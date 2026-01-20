/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'wb-bg': 'var(--color-bg)',
        'wb-sidebar': 'var(--color-sidebar)',
        'wb-panel': 'var(--color-panel)',
        'wb-border': 'var(--color-border)',
        'wb-accent': 'var(--color-accent)',
        'wb-text': 'var(--color-text)',
        'wb-muted': 'var(--color-text-muted)',
        'wb-success': 'var(--color-success)',
        'wb-error': 'var(--color-error)',
        'wb-warning': 'var(--color-warning)',
      },
    },
  },
  plugins: [],
};

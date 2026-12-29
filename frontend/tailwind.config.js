/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--brand-canvas)',
        surface: 'var(--brand-surface)',
        border: 'var(--brand-border)',
        ink: 'var(--brand-ink)',
        muted: 'var(--brand-muted)',
        accent: 'var(--brand-accent)',
        clarify: 'var(--brand-clarify)',
        sqlbg: 'var(--brand-sql-bg)',
        sqlink: 'var(--brand-sql-ink)',
        sqlmuted: 'var(--brand-sql-muted)',
        sqlkw: 'var(--brand-sql-kw)',
        sqlstr: 'var(--brand-sql-str)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
    },
  },
  plugins: [],
};

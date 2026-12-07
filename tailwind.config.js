export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#f6f3ec', ivory: '#fbfaf6', ink: '#16231f', muted: '#5f6b66',
        line: '#e4dfd3', forest: '#1f4a3f', canopy: '#14302a', deep: '#0e221d',
        lawn: '#e1e9e9', cream: '#f0ece2', amber: '#8a5a12',
        brass: { DEFAULT: '#a8844b', light: '#c9a96e', soft: '#f3ead9' },
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Newsreader Variable"', 'Newsreader', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(20 48 42 / 0.04), 0 4px 16px -4px rgb(20 48 42 / 0.08)',
        float: '0 2px 6px rgb(20 48 42 / 0.06), 0 18px 48px -12px rgb(20 48 42 / 0.28)',
      },
      keyframes: {
        'slide-in': { from: { opacity: 0, transform: 'translateX(16px)' }, to: { opacity: 1, transform: 'none' } },
        'rise': { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'none' } },
        'fade': { from: { opacity: 0 }, to: { opacity: 1 } },
        'wall-rise': {
          '0%': { opacity: 0, transform: 'perspective(1400px) rotateX(78deg) translateY(60px) scale(0.82)' },
          '60%': { opacity: 1 },
          '100%': { opacity: 1, transform: 'perspective(1400px) rotateX(0) translateY(0) scale(1)' },
        },
        'wall-sink': {
          from: { opacity: 1, transform: 'perspective(1400px) rotateX(0) scale(1)' },
          to: { opacity: 0, transform: 'perspective(1400px) rotateX(70deg) translateY(40px) scale(0.85)' },
        },
      },
      animation: {
        'slide-in': 'slide-in 280ms cubic-bezier(.2,.8,.2,1) both',
        rise: 'rise 320ms cubic-bezier(.2,.8,.2,1) both',
        fade: 'fade 200ms ease-out both',
        'wall-rise': 'wall-rise 950ms 380ms cubic-bezier(.2,.75,.2,1) both',
        'wall-sink': 'wall-sink 280ms ease-in both',
      },
    },
  },
};

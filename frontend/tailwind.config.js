/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0a0a0a',
          'bg-light': '#111111',
          'bg-panel': '#0d0d0d',
          primary: '#33ff00',
          secondary: '#ffb000',
          muted: '#1f521f',
          error: '#ff3333',
          dim: '#2a2a2a',
          border: '#1a3a1a',
          'text-dim': '#4a4a4a',
          'text-mid': '#888888',
          cyan: '#00ffff',
          magenta: '#ff00ff',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', 'monospace'],
      },
      borderRadius: {
        none: '0',
      },
      boxShadow: {
        'glow-green': '0 0 10px rgba(51, 255, 0, 0.3), 0 0 20px rgba(51, 255, 0, 0.1)',
        'glow-amber': '0 0 10px rgba(255, 176, 0, 0.3), 0 0 20px rgba(255, 176, 0, 0.1)',
        'glow-cyan': '0 0 10px rgba(0, 255, 255, 0.3), 0 0 20px rgba(0, 255, 255, 0.1)',
        'glow-error': '0 0 10px rgba(255, 51, 51, 0.3), 0 0 20px rgba(255, 51, 51, 0.1)',
      },
      animation: {
        'blink': 'blink 1s step-end infinite',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
        'scanline': 'scanline 8s linear infinite',
        'typing': 'typing 3.5s steps(40, end)',
        'flicker': 'flicker 0.15s infinite',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        'glow-pulse': {
          '0%, 100%': { textShadow: '0 0 5px rgba(51,255,0,0.5)' },
          '50%': { textShadow: '0 0 20px rgba(51,255,0,0.8), 0 0 40px rgba(51,255,0,0.3)' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        typing: {
          '0%': { width: '0' },
          '100%': { width: '100%' },
        },
        flicker: {
          '0%': { opacity: '0.97' },
          '50%': { opacity: '1' },
          '100%': { opacity: '0.98' },
        },
      },
    },
  },
  plugins: [],
};

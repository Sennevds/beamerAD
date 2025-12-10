/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Original colors (kept for backwards compatibility if needed)
                'ad-blue-dark': '#1e293b',
                'ad-blue-card': '#243b61',
                'ad-blue-light': '#334b75',
                'ad-green': '#4ade80',
                'ad-text-sub': '#94a3b8',

                // Projection-Optimized Colors for High Ambient Light
                'proj-bg': '#000000',
                'proj-card-primary': '#0066FF',
                'proj-card-secondary': '#0052CC',
                'proj-card-accent': '#3399FF',
                'proj-active': '#00FF00',
                'proj-active-glow': '#33FF33',
                'proj-text-primary': '#000000',
                'proj-text-inverse': '#FFFFFF',
                'proj-text-accent': '#FFFF00',
                'proj-score-bg': '#FFCC00',
                'proj-score-text': '#000000',
                'proj-border-active': '#00FF00',
                'proj-border-normal': '#FFFFFF',
                'proj-border-accent': '#FF0000',
                'proj-stat-label': '#000000',
                'proj-stat-bg': '#FFFFFF',
                'proj-cricket-open': '#FFFFFF',
                'proj-cricket-closed': '#00FF00',
                'proj-cricket-bg': '#0066FF',
                'proj-header-bg': '#1A1A1A',
                'proj-header-text': '#FFFF00',
                'proj-throw-bg': '#FF6600',
                'proj-throw-text': '#000000',
            },
            fontFamily: {
                'sans': ['Inter', 'sans-serif'],
                'mono': ['"JetBrains Mono"', 'monospace'],
            },
            borderWidth: {
                '3': '3px',
                '5': '5px',
                '6': '6px',
                '8': '8px',
            },
            boxShadow: {
                'card': '0 0 0 4px rgba(255, 255, 255, 0.8)',
                'card-active': '0 0 0 6px #00FF00, 0 0 20px 8px rgba(0, 255, 0, 0.6)',
                'glow': '0 0 30px 10px currentColor',
            },
            fontWeight: {
                'extra-bold': '800',
                'ultra-bold': '900',
            }
        },
    },
    plugins: [],
}

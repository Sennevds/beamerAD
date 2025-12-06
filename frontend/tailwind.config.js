/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'ad-blue-dark': '#1e293b', // slate-900 approx
                'ad-blue-card': '#243b61', // The card background
                'ad-blue-light': '#334b75', // Lighter accents
                'ad-green': '#4ade80', // Active player/success
                'ad-text-sub': '#94a3b8', // Slate-400 for stats labels
            },
            fontFamily: {
                'sans': ['Inter', 'sans-serif'],
                'mono': ['"JetBrains Mono"', 'monospace'],
            },
            boxShadow: {
                'card': '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.15)',
            }
        },
    },
    plugins: [],
}

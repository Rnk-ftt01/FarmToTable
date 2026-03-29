import type { Config } from 'tailwindcss'

const config: Config = {
    content: [
        './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
        './src/components/**/*.{js,ts,jsx,tsx,mdx}',
        './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                display: ['var(--font-playfair)', 'Georgia', 'serif'],
                sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
            },
            colors: {
                // Cream palette
                cream: {
                    50: '#FDFAF4',
                    100: '#F8F2E6',
                    200: '#F3E9D2',
                    300: '#EDD9B0',
                    400: '#E2C88A',
                    DEFAULT: '#F5F0E8',
                },
                // Gold/Bronze accent
                gold: {
                    light: '#C9A86C',
                    DEFAULT: '#A67C52',
                    dark: '#8B6340',
                },
                // Deep navy (sidebar)
                navy: {
                    light: '#253560',
                    DEFAULT: '#1A2744',
                    dark: '#111A30',
                },
                // Forest green (primary action)
                forest: {
                    light: '#3D7A40',
                    DEFAULT: '#2C5F2E',
                    dark: '#1E4220',
                },
                // Status colors
                status: {
                    draft: '#6B7280',
                    awaiting: '#3B82F6',
                    confirmed: '#10B981',
                    production: '#8B5CF6',
                    completed: '#065F46',
                    cancelled: '#EF4444',
                },
            },
            borderRadius: {
                'xl': '12px',
                '2xl': '16px',
            },
            boxShadow: {
                card: '0 2px 12px rgba(26, 39, 68, 0.08)',
                'card-hover': '0 8px 24px rgba(26, 39, 68, 0.14)',
                modal: '0 20px 60px rgba(26, 39, 68, 0.18)',
            },
        },
    },
    plugins: [],
}
export default config

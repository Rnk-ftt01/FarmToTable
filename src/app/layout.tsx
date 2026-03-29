import type { Metadata } from 'next'
import { ThemeProvider } from 'next-themes'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
    title: 'Farm to Table — Admin Dashboard',
    description: 'Admin dashboard for Farm to Table Food Processing, Qatar',
    icons: {
        icon: '/logo.png',
        apple: '/logo.png',
    },
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body>
                <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
                    {children}
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            style: {
                                fontFamily: 'var(--font-dm-sans, DM Sans, system-ui)',
                                borderRadius: '12px',
                            },
                        }}
                    />
                </ThemeProvider>
            </body>
        </html>
    )
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { getSupabaseClient } from '@/lib/supabase'
import { Eye, EyeOff, Sun, Moon, Loader2 } from 'lucide-react'
import Image from 'next/image'

export default function LoginPage() {
    const router = useRouter()
    const { theme, setTheme } = useTheme()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const supabase = getSupabaseClient()

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
            setError(error.message)
            setLoading(false)
        } else {
            router.push('/dashboard')
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* Background decorative elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-[0.04]" style={{ background: 'radial-gradient(circle, var(--gold), transparent)' }} />
                <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full opacity-[0.04]" style={{ background: 'radial-gradient(circle, var(--forest), transparent)' }} />
                {/* Subtle grain pattern */}
                <div
                    className="absolute inset-0 opacity-[0.015]"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
                        backgroundSize: '150px',
                    }}
                />
            </div>

            {/* Theme toggle */}
            <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="absolute top-4 right-4 p-2 rounded-xl transition-all"
                style={{ color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Login card */}
            <div className="card w-full max-w-md p-8 animate-scale-in">
                {/* Logo */}
                <div className="flex flex-col items-center mb-8">
                    <div
                        className="w-24 h-24 rounded-full overflow-hidden mb-4 border-4"
                        style={{ borderColor: 'var(--gold)' }}
                    >
                        <Image
                            src="/logo.png"
                            alt="Farm to Table"
                            width={96}
                            height={96}
                            className="object-contain w-full h-full"
                            priority
                        />
                    </div>
                    <h1 className="font-display text-2xl font-bold text-center" style={{ color: 'var(--text-primary)' }}>
                        Farm to Table
                    </h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        فارم تو تيبل للأغذية
                    </p>
                    <div className="mt-3 px-3 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                        Admin Dashboard
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label className="label">Email Address</label>
                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="input-field"
                            placeholder="admin@farmtotable.qa"
                            required
                        />
                    </div>
                    <div>
                        <label className="label">Password</label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                className="input-field pr-10"
                                placeholder="••••••••"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3 rounded-xl text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400">
                            <span>⚠</span>
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-full justify-center py-3 text-base mt-2 disabled:opacity-60"
                    >
                        {loading ? (
                            <><Loader2 size={18} className="animate-spin" /> Signing in...</>
                        ) : (
                            'Sign In'
                        )}
                    </button>
                </form>

                <p className="text-center text-xs mt-6" style={{ color: 'var(--text-muted)' }}>
                    Contact your administrator to create an account
                </p>
            </div>
        </div>
    )
}

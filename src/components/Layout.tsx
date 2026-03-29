'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
    LayoutDashboard, Users, Package, ShoppingCart,
    Settings, AlertTriangle, Menu, X, LogOut,
    Sun, Moon, Tag, Phone
} from 'lucide-react'
import { getSupabaseClient } from '@/lib/supabase'
import Image from 'next/image'

const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { label: 'Customers', icon: Users, href: '/customers' },
    { label: 'Products', icon: Package, href: '/products' },
    { label: 'Categories', icon: Tag, href: '/categories' },
    { label: 'Orders', icon: ShoppingCart, href: '/orders' },
    { label: 'Bot Settings', icon: Settings, href: '/bot-settings' },
    { label: 'Contacts', icon: Phone, href: '/contacts' },
    { label: 'Escalations', icon: AlertTriangle, href: '/escalations' },
]

export default function Layout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const router = useRouter()
    const { theme, setTheme } = useTheme()
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [userEmail, setUserEmail] = useState<string>('')
    const [unresolvedCount, setUnresolvedCount] = useState(0)
    const supabase = getSupabaseClient()

    useEffect(() => {
        setMounted(true)
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUserEmail(session?.user?.email ?? '')
        })
        supabase
            .from('escalations')
            .select('id', { count: 'exact', head: true })
            .eq('resolved', false)
            .then(({ count }) => setUnresolvedCount(count ?? 0))
    }, [supabase])

    const handleSignOut = async () => {
        await supabase.auth.signOut()
        router.push('/login')
    }

    const pageTitle = navItems.find(n => pathname?.startsWith(n.href))?.label ?? 'Dashboard'

    const NavLink = ({ item }: { item: typeof navItems[0] }) => {
        const isActive = pathname?.startsWith(item.href)
        const Icon = item.icon
        return (
            <Link
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`sidebar-link relative ${isActive ? 'active' : ''}`}
            >
                <Icon size={18} className="shrink-0" />
                <span>{item.label}</span>
                {item.href === '/escalations' && unresolvedCount > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                        {unresolvedCount}
                    </span>
                )}
            </Link>
        )
    }

    const ThemeToggle = () => {
        if (!mounted) return <div className="w-8 h-8" />
        return (
            <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-xl transition-all duration-200 hover:scale-110"
                style={{ background: 'rgba(255,255,255,0.1)' }}
                title="Toggle theme"
            >
                {theme === 'dark' ? (
                    <Sun size={16} className="text-yellow-300" />
                ) : (
                    <Moon size={16} className="text-blue-200" />
                )}
            </button>
        )
    }

    return (
        <div className="flex h-screen overflow-hidden">
            {/* Desktop Sidebar */}
            <aside
                className="hidden md:flex flex-col w-60 shrink-0 h-full"
                style={{ backgroundColor: 'var(--sidebar-bg)' }}
            >
                {/* Logo */}
                <div className="p-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-white/10 shrink-0 border-2" style={{ borderColor: 'var(--gold)' }}>
                            <Image src="/logo.png" alt="Farm to Table" width={40} height={40} className="object-contain w-full h-full" priority />
                        </div>
                        <div>
                            <div className="text-white font-display font-semibold text-sm leading-tight">Farm to Table</div>
                            <div className="text-xs" style={{ color: 'var(--gold)' }}>Admin Dashboard</div>
                        </div>
                    </div>
                </div>

                {/* Nav */}
                <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                    {navItems.map(item => <NavLink key={item.href} item={item} />)}
                </nav>

                {/* Bottom */}
                <div className="p-3 border-t space-y-2" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                    <div className="flex items-center gap-2 px-3 py-2">
                        <ThemeToggle />
                        <span className="text-xs truncate flex-1" style={{ color: 'rgba(255,255,255,0.5)' }}>{userEmail}</span>
                    </div>
                    <button onClick={handleSignOut} className="sidebar-link w-full opacity-70 hover:opacity-100">
                        <LogOut size={18} />
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex">
                    <div
                        className="absolute inset-0 bg-black/50"
                        onClick={() => setSidebarOpen(false)}
                    />
                    <aside className="relative w-64 h-full flex flex-col z-10 animate-slide-in" style={{ backgroundColor: 'var(--sidebar-bg)' }}>
                        <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full overflow-hidden border" style={{ borderColor: 'var(--gold)' }}>
                                    <Image src="/logo.png" alt="Farm to Table" width={32} height={32} className="object-contain w-full h-full" />
                                </div>
                                <span className="text-white font-display font-semibold text-sm">Farm to Table</span>
                            </div>
                            <button onClick={() => setSidebarOpen(false)} className="text-white/60 hover:text-white">
                                <X size={20} />
                            </button>
                        </div>
                        <nav className="flex-1 p-3 space-y-1">
                            {navItems.map(item => <NavLink key={item.href} item={item} />)}
                        </nav>
                        <div className="p-3 border-t space-y-2" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                            <div className="flex items-center gap-2 px-3">
                                <ThemeToggle />
                                <span className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.5)' }}>{userEmail}</span>
                            </div>
                            <button onClick={handleSignOut} className="sidebar-link w-full opacity-70">
                                <LogOut size={18} />Sign Out
                            </button>
                        </div>
                    </aside>
                </div>
            )}

            {/* Main area */}
            <div className="flex flex-col flex-1 min-w-0 relative">
                {/* Mobile Hamburger Trigger - ONLY VISIBLE ON MOBILE */}
                {!sidebarOpen && (
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="md:hidden fixed top-4 left-4 z-40 p-2 rounded-xl bg-card shadow-modal border border-border"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        <Menu size={20} />
                    </button>
                )}

                {/* Page content */}
                <main className="flex-1 overflow-y-auto p-6 md:p-8">
                    {children}
                </main>

                {/* Mobile bottom tabs */}
                <nav className="md:hidden shrink-0 border-t flex" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
                    {navItems.slice(0, 5).map(item => {
                        const isActive = pathname?.startsWith(item.href)
                        const Icon = item.icon
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="flex-1 flex flex-col items-center justify-center py-2 gap-1 transition-colors relative"
                                style={{ color: isActive ? 'var(--forest)' : 'var(--text-muted)' }}
                            >
                                <Icon size={20} />
                                <span className="text-xs font-medium">{item.label.split(' ')[0]}</span>
                                {item.href === '/escalations' && unresolvedCount > 0 && (
                                    <span className="absolute top-1 right-1/4 bg-red-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">
                                        {unresolvedCount}
                                    </span>
                                )}
                            </Link>
                        )
                    })}
                </nav>
            </div>
        </div>
    )
}

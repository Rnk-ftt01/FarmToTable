'use client'

import { useEffect, useState } from 'react'
import type { LucideIcon } from 'lucide-react'

interface StatsCardProps {
    title: string
    value: number | string
    icon: LucideIcon
    color?: string
    loading?: boolean
    delay?: number
}

export default function StatsCard({ title, value, icon: Icon, color = 'var(--forest)', loading = false, delay = 0 }: StatsCardProps) {
    const [displayed, setDisplayed] = useState(0)
    const numValue = typeof value === 'number' ? value : parseInt(String(value)) || 0

    useEffect(() => {
        if (loading || typeof value !== 'number') return
        const start = 0
        const duration = 800
        const startTime = performance.now()
        const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime
            const progress = Math.min(elapsed / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 3)
            setDisplayed(Math.round(start + (numValue - start) * eased))
            if (progress < 1) requestAnimationFrame(animate)
        }
        const timer = setTimeout(() => requestAnimationFrame(animate), delay)
        return () => clearTimeout(timer)
    }, [numValue, loading, delay, value])

    return (
        <div className="card p-5 animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>{title}</p>
                    {loading ? (
                        <div className="h-8 w-20 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--border)' }} />
                    ) : (
                        <p className="text-3xl font-display font-bold animate-count-up" style={{ color: 'var(--text-primary)' }}>
                            {typeof value === 'number' ? displayed.toLocaleString() : value}
                        </p>
                    )}
                </div>
                <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${color}18`, color }}
                >
                    <Icon size={20} />
                </div>
            </div>
        </div>
    )
}

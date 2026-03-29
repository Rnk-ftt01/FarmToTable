'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
    open: boolean
    onClose: () => void
    title: string
    children: React.ReactNode
    maxWidth?: string
}

export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }: ModalProps) {
    useEffect(() => {
        if (open) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => { document.body.style.overflow = '' }
    }, [open])

    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                onClick={onClose}
            />
            {/* Modal */}
            <div
                className={`relative w-full ${maxWidth} animate-scale-in rounded-2xl shadow-modal max-h-[90vh] flex flex-col`}
                style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)' }}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b shrink-0" style={{ borderColor: 'var(--border)' }}>
                    <h2 className="font-display font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>{title}</h2>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        <X size={18} />
                    </button>
                </div>
                {/* Content */}
                <div className="overflow-y-auto flex-1 p-5">
                    {children}
                </div>
            </div>
        </div>
    )
}

'use client'

import { AlertTriangle } from 'lucide-react'

interface ConfirmDialogProps {
    open: boolean
    onClose: () => void
    onConfirm: () => void
    title: string
    message: string
    confirmLabel?: string
    danger?: boolean
}

export default function ConfirmDialog({
    open, onClose, onConfirm, title, message,
    confirmLabel = 'Confirm', danger = true
}: ConfirmDialogProps) {
    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-sm animate-scale-in rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${danger ? 'bg-red-100 dark:bg-red-900/30' : 'bg-amber-100 dark:bg-amber-900/30'}`}>
                    <AlertTriangle size={22} className={danger ? 'text-red-500' : 'text-amber-500'} />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>{title}</h3>
                <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>{message}</p>
                <div className="flex gap-3">
                    <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
                    <button
                        onClick={() => { onConfirm(); onClose() }}
                        className={`flex-1 justify-center px-4 py-2 rounded-xl font-medium text-sm text-white transition-all ${danger ? 'bg-red-500 hover:bg-red-600' : 'bg-amber-500 hover:bg-amber-600'}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}

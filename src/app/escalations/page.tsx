'use client'

import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import { AlertTriangle, CheckCircle2, MessageSquare, Phone, User, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'

interface Escalation {
    id: number
    customer_id: number
    phone_number: string | null
    reason: string
    salesman_notified: boolean | null | string
    conversation_snapshot: any[] | null
    resolved: boolean
    created_at: string
    customers: {
        customer_name: string
        phone_number: string
    }
}

export default function EscalationsPage() {
    const [escalations, setEscalations] = useState<Escalation[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState<'unresolved' | 'all'>('unresolved')
    const [snapshotOpen, setSnapshotOpen] = useState(false)
    const [selectedEscalation, setSelectedEscalation] = useState<Escalation | null>(null)
    const [messages, setMessages] = useState<any[]>([])
    const [loadingMessages, setLoadingMessages] = useState(false)

    const supabase = getSupabaseClient()

    useEffect(() => {
        loadEscalations()
    }, [filter])

    const loadEscalations = async () => {
        setLoading(true)
        let query = supabase
            .from('escalations')
            .select('*, customers(customer_name, phone_number)')
            .order('created_at', { ascending: false })

        if (filter === 'unresolved') {
            query = query.eq('resolved', false)
        }

        const { data, error } = await query
        if (error) {
            toast.error(error.message)
        } else {
            setEscalations(data ?? [])
        }
        setLoading(false)
    }

    const markResolved = async (id: number) => {
        const { error } = await supabase
            .from('escalations')
            .update({ resolved: true })
            .eq('id', id)

        if (error) {
            toast.error(error.message)
        } else {
            toast.success('Escalation marked as resolved')
            loadEscalations()
        }
    }

    const viewSnapshot = async (escalation: Escalation) => {
        setSelectedEscalation(escalation)
        setSnapshotOpen(true)
        setLoadingMessages(true)

        // Try to use snapshot from the escalation record first
        if (escalation.conversation_snapshot && Array.isArray(escalation.conversation_snapshot)) {
            setMessages(escalation.conversation_snapshot)
            setLoadingMessages(false)
            return
        }

        // Fallback: Fetch from conversation_state
        const { data, error } = await supabase
            .from('conversation_state')
            .select('conversation_history')
            .eq('phone_number', escalation.phone_number || escalation.customers?.phone_number)
            .single()

        if (error) {
            if (error.code !== 'PGRST116') {
                console.error('Failed to load conversation history:', error)
            }
            setMessages([])
        } else {
            setMessages(data?.conversation_history ?? [])
        }
        setLoadingMessages(false)
    }

    return (
        <Layout>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                    <div>
                        <h1 className="page-title flex items-center gap-2">
                            Escalations
                            {escalations.some(e => !e.resolved) && (
                                <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
                            )}
                        </h1>
                        <p className="text-sm text-muted">Issues handed off to human salesmen for manual resolution.</p>
                    </div>
                    <div className="flex gap-2">
                        <div className="flex rounded-xl overflow-hidden border border-border" style={{ backgroundColor: 'var(--bg-card)' }}>
                            <button
                                onClick={() => setFilter('unresolved')}
                                className={`px-4 py-2 text-xs font-semibold transition-colors ${filter === 'unresolved' ? 'bg-red-500 text-white' : 'text-secondary hover:bg-primary'}`}
                            >
                                Unresolved Only
                            </button>
                            <button
                                onClick={() => setFilter('all')}
                                className={`px-4 py-2 text-xs font-semibold transition-colors ${filter === 'all' ? 'bg-secondary text-white' : 'text-secondary hover:bg-primary'}`}
                            >
                                Show All
                            </button>
                        </div>
                        <button onClick={loadEscalations} className="btn-secondary p-2">
                            <RotateCcw size={16} />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {loading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="card p-6 h-32 animate-pulse bg-primary/20" />
                        ))
                    ) : escalations.length === 0 ? (
                        <div className="card p-12 text-center space-y-3">
                            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 text-green-600 rounded-full flex items-center justify-center mx-auto">
                                <CheckCircle2 size={32} />
                            </div>
                            <h3 className="font-display font-bold text-primary">All Clear!</h3>
                            <p className="text-sm text-muted">No unresolved escalations at the moment.</p>
                        </div>
                    ) : (
                        escalations.map((item) => (
                            <div key={item.id} className={`card overflow-hidden border-l-4 ${item.resolved ? 'border-l-green-500' : 'border-l-red-500'}`}>
                                <div className="p-6 flex flex-col md:flex-row gap-6">
                                    <div className="flex-1 space-y-4">
                                        <div className="flex flex-wrap gap-4 items-center">
                                            <div className="flex items-center gap-1.5 text-sm font-bold text-primary">
                                                <User size={16} className="text-gold" />
                                                {item.customers?.customer_name}
                                            </div>
                                            <div className="flex items-center gap-1.5 text-xs text-secondary font-mono">
                                                <Phone size={14} className="text-muted" />
                                                {item.customers?.phone_number}
                                            </div>
                                            <div className="text-[10px] uppercase tracking-wider text-muted font-bold">
                                                {format(new Date(item.created_at), 'dd MMM yyyy, HH:mm')}
                                            </div>
                                        </div>

                                        <div className="bg-primary/30 p-4 rounded-xl">
                                            <p className="text-xs font-bold text-muted uppercase tracking-widest mb-1">Reason for Escalation</p>
                                            <p className="text-sm text-primary italic">&quot;{item.reason}&quot;</p>
                                        </div>

                                        <div className="text-xs text-secondary">
                                            Salesman Notified: <span className="font-bold text-primary">
                                                {item.salesman_notified === true ? 'Yes' : item.salesman_notified === false ? 'No' : (item.salesman_notified || 'None')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex md:flex-col gap-2 justify-end">
                                        {!item.resolved && (
                                            <button
                                                onClick={() => markResolved(item.id)}
                                                className="btn-primary bg-red-500 hover:bg-red-600 border-none text-white text-xs"
                                            >
                                                <CheckCircle2 size={14} /> Mark Resolved
                                            </button>
                                        )}
                                        <button
                                            onClick={() => viewSnapshot(item)}
                                            className="btn-secondary text-xs"
                                        >
                                            <MessageSquare size={14} /> View Chat
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <Modal
                open={snapshotOpen}
                onClose={() => setSnapshotOpen(false)}
                title={`Conversation Snapshot: ${selectedEscalation?.customers?.customer_name}`}
                maxWidth="max-w-2xl"
            >
                <div className="space-y-4 max-h-[60vh] overflow-y-auto p-2">
                    {loadingMessages ? (
                        <div className="flex justify-center p-8"><Loader2 size={24} className="animate-spin text-gold" /></div>
                    ) : messages.length === 0 ? (
                        <p className="text-center text-muted py-8 italic text-sm">No recent messages found in log.</p>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {messages.map((m, i) => {
                                // Map different possible formats to a standard rendering
                                // Determine if this is a CUSTOMER message (User)
                                const role = String(m.direction || m.role || m.sender || '').toLowerCase()
                                const isUser = ['inbound', 'user', 'customer', 'human', 'client'].includes(role)

                                const text = m.message_text || m.content || m.text || m.message
                                const time = m.created_at || m.timestamp || m.time

                                return (
                                    <div key={i} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                                        <div className={`max-w-[85%] p-3 rounded-2xl text-xs shadow-sm ${isUser
                                            ? 'bg-forest text-white rounded-tl-none' // Customer: Green, Left
                                            : 'bg-card border border-border text-primary rounded-tr-none' // Farmy: White, Right
                                            }`}>
                                            <p className="whitespace-pre-wrap">{text}</p>
                                            {time && (
                                                <p className={`text-[9px] mt-1.5 opacity-60 ${isUser ? 'text-left' : 'text-right'}`}>
                                                    {format(new Date(time), 'HH:mm')}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
                <div className="mt-6 border-t border-border pt-4 flex justify-between items-center text-[10px] text-muted uppercase tracking-widest">
                    <span>Last 10 messages</span>
                    <button onClick={() => selectedEscalation && viewSnapshot(selectedEscalation)} className="hover:text-gold transition-colors">
                        Refresh Chat
                    </button>
                </div>
            </Modal>
        </Layout>
    )
}

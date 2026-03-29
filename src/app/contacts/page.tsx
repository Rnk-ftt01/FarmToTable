'use client'

import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Plus, Edit2, ToggleLeft, ToggleRight, Loader2, Phone } from 'lucide-react'
import { toast } from 'sonner'

interface Contact {
    id: string
    name: string
    phone_number: string
    role: string
    is_active: boolean
}

const STANDARD_ROLES = ['admin', 'accounts', 'production', 'salesman']

const emptyForm = { name: '', phone_number: '', role: 'admin', customRole: '', is_active: true }

export default function ContactsPage() {
    const [contacts, setContacts] = useState<Contact[]>([])
    const [loading, setLoading] = useState(true)
    const [modalOpen, setModalOpen] = useState(false)
    const [editContact, setEditContact] = useState<Contact | null>(null)
    const [form, setForm] = useState(emptyForm)
    const [saving, setSaving] = useState(false)
    const [togglingId, setTogglingId] = useState<string | null>(null)
    const [confirmToggle, setConfirmToggle] = useState<Contact | null>(null)
    const supabase = getSupabaseClient()

    useEffect(() => { loadContacts() }, [])

    const loadContacts = async () => {
        setLoading(true)
        const { data, error } = await supabase
            .from('contacts')
            .select('*')
            .order('name')
        if (error) {
            toast.error(error.message)
        } else {
            setContacts(data ?? [])
        }
        setLoading(false)
    }

    const openAdd = () => {
        setEditContact(null)
        setForm(emptyForm)
        setModalOpen(true)
    }

    const openEdit = (c: Contact) => {
        setEditContact(c)
        const isCustom = !STANDARD_ROLES.includes(c.role)
        setForm({
            name: c.name,
            phone_number: c.phone_number,
            role: isCustom ? 'custom' : c.role,
            customRole: isCustom ? c.role : '',
            is_active: c.is_active,
        })
        setModalOpen(true)
    }

    const getEffectiveRole = () => form.role === 'custom' ? form.customRole.trim() : form.role

    const handleSave = async () => {
        if (!form.name.trim() || !form.phone_number.trim()) {
            return toast.error('Name and phone number are required')
        }
        const roleValue = getEffectiveRole()
        if (!roleValue) return toast.error('Role is required')

        // Strip any + prefix from phone number
        const phone = form.phone_number.trim().replace(/^\+/, '')

        setSaving(true)
        const payload = {
            name: form.name.trim(),
            phone_number: phone,
            role: roleValue,
            is_active: form.is_active,
        }

        const { error } = editContact
            ? await supabase.from('contacts').update(payload).eq('id', editContact.id)
            : await supabase.from('contacts').insert(payload)

        setSaving(false)
        if (error) return toast.error(error.message)
        toast.success(editContact ? 'Contact updated' : 'Contact added')
        setModalOpen(false)
        loadContacts()
    }

    const handleToggleActive = async (c: Contact) => {
        setTogglingId(c.id)
        const { error } = await supabase
            .from('contacts')
            .update({ is_active: !c.is_active })
            .eq('id', c.id)
        if (error) {
            toast.error(error.message)
        } else {
            toast.success(`${c.name} ${c.is_active ? 'deactivated' : 'activated'}`)
            setContacts(prev => prev.map(x => x.id === c.id ? { ...x, is_active: !x.is_active } : x))
        }
        setTogglingId(null)
        setConfirmToggle(null)
    }

    const roleColor = (role: string) => {
        switch (role) {
            case 'admin': return { bg: 'rgba(239,68,68,0.1)', color: '#ef4444' }
            case 'accounts': return { bg: 'rgba(59,130,246,0.1)', color: '#3b82f6' }
            case 'production': return { bg: 'rgba(234,179,8,0.15)', color: 'var(--gold)' }
            case 'salesman': return { bg: 'rgba(27,79,42,0.15)', color: 'var(--forest)' }
            default: return { bg: 'var(--bg-primary)', color: 'var(--text-secondary)' }
        }
    }

    return (
        <Layout>
            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div>
                        <h1 className="page-title">Contacts</h1>
                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            People who receive PO copies, notifications, and alerts.
                        </p>
                    </div>
                    <button onClick={openAdd} className="btn-primary">
                        <Plus size={16} /> Add Contact
                    </button>
                </div>

                {/* Table */}
                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-primary)' }}>
                                    {['Name', 'Phone Number', 'Role', 'Status', 'Actions'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 4 }).map((_, i) => (
                                        <tr key={i} className="table-row">
                                            {Array.from({ length: 5 }).map((_, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 rounded animate-pulse" style={{ backgroundColor: 'var(--border)', width: '80px' }} />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : contacts.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-16 text-center" style={{ color: 'var(--text-muted)' }}>
                                            <div className="flex flex-col items-center gap-2">
                                                <Phone size={32} style={{ color: 'var(--border)' }} />
                                                <span className="text-sm">No contacts yet. Add your first contact!</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : contacts.map(c => {
                                    const rc = roleColor(c.role)
                                    return (
                                        <tr key={c.id} className="table-row">
                                            <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>{c.name}</td>
                                            <td className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                                                <div className="flex items-center gap-1">
                                                    <Phone size={11} style={{ color: 'var(--text-muted)' }} />
                                                    {c.phone_number}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className="px-2.5 py-0.5 rounded-full text-xs font-medium capitalize"
                                                    style={{ backgroundColor: rc.bg, color: rc.color }}
                                                >
                                                    {c.role}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${c.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                                                    {c.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={() => openEdit(c)}
                                                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                                        style={{ color: 'var(--text-secondary)' }}
                                                        title="Edit"
                                                    >
                                                        <Edit2 size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => setConfirmToggle(c)}
                                                        disabled={togglingId === c.id}
                                                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                                        style={{ color: c.is_active ? '#E67E22' : 'var(--forest)' }}
                                                        title={c.is_active ? 'Deactivate' : 'Activate'}
                                                    >
                                                        {togglingId === c.id
                                                            ? <Loader2 size={16} className="animate-spin" />
                                                            : c.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />
                                                        }
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Add / Edit Modal */}
            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editContact ? 'Edit Contact' : 'Add New Contact'}>
                <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="label">Name *</label>
                            <input
                                className="input-field"
                                placeholder="e.g. Qasim Bilal"
                                value={form.name}
                                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="label">Phone Number * <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>(without + prefix)</span></label>
                            <input
                                className="input-field font-mono"
                                placeholder="e.g. 97412345678"
                                value={form.phone_number}
                                onChange={e => setForm(f => ({ ...f, phone_number: e.target.value.replace(/^\+/, '') }))}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="label">Role *</label>
                        <select
                            className="input-field"
                            value={form.role}
                            onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                        >
                            <option value="admin">Admin</option>
                            <option value="accounts">Accounts</option>
                            <option value="production">Production</option>
                            <option value="salesman">Salesman</option>
                            <option value="custom">Custom…</option>
                        </select>
                    </div>

                    {form.role === 'custom' && (
                        <div>
                            <label className="label">Custom Role Name *</label>
                            <input
                                className="input-field"
                                placeholder="e.g. logistics"
                                value={form.customRole}
                                onChange={e => setForm(f => ({ ...f, customRole: e.target.value }))}
                                autoFocus
                            />
                        </div>
                    )}

                    <div>
                        <label className="label">Status</label>
                        <div className="flex items-center gap-3 mt-1">
                            <button
                                type="button"
                                onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                                className={`relative w-11 h-6 rounded-full transition-colors ${form.is_active ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                            >
                                <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow ${form.is_active ? 'left-6' : 'left-1'}`} />
                            </button>
                            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                {form.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-1">
                        <button onClick={() => setModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
                            {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : editContact ? 'Save Changes' : 'Add Contact'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Confirm toggle */}
            <ConfirmDialog
                open={!!confirmToggle}
                onClose={() => setConfirmToggle(null)}
                onConfirm={() => confirmToggle && handleToggleActive(confirmToggle)}
                title={confirmToggle?.is_active ? 'Deactivate Contact?' : 'Activate Contact?'}
                message={`${confirmToggle?.is_active ? 'Deactivate' : 'Activate'} ${confirmToggle?.name}?`}
                confirmLabel={confirmToggle?.is_active ? 'Deactivate' : 'Activate'}
                danger={confirmToggle?.is_active}
            />
        </Layout>
    )
}

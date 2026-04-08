'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Plus, Search, Edit2, Eye, ToggleLeft, ToggleRight, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface Product {
    id: number
    product_description: string
    custom_price: number | null
}

interface Customer {
    id: number
    customer_name: string
    phone_number: string
    language: string
    salesman_name: string
    salesman_contact: string
    is_active: boolean
    created_at: string
    customer_products?: { id: number; products: { product_description: string } }[]
}

interface ProductOption {
    id: number
    product_description: string
    unit_price: number
    category: string
}

const emptyForm = {
    customer_name: '', phone_number: '', language: 'en',
    salesman_name: '', salesman_contact: '', is_active: true,
    selectedProducts: [] as { product_id: number; custom_price: string }[]
}

export default function CustomersPage() {
    const router = useRouter()
    const [customers, setCustomers] = useState<Customer[]>([])
    const [productOptions, setProductOptions] = useState<ProductOption[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all')
    const [modalOpen, setModalOpen] = useState(false)
    const [editCustomer, setEditCustomer] = useState<Customer | null>(null)
    const [form, setForm] = useState(emptyForm)
    const [saving, setSaving] = useState(false)
    const [confirmToggle, setConfirmToggle] = useState<Customer | null>(null)
    const supabase = getSupabaseClient()

    useEffect(() => { loadAll() }, [])

    const loadAll = async () => {
        const [{ data: custData }, { data: prodData }] = await Promise.all([
            supabase.from('customers').select('*, customer_products(id, products(product_description))').order('customer_name'),
            supabase.from('products').select('id, product_description, unit_price, category, categories(category_name)').eq('is_active', true).order('category'),
        ])
        setCustomers(custData ?? [])
        setProductOptions(prodData ?? [])
        setLoading(false)
    }

    const openAdd = () => {
        setEditCustomer(null)
        setForm(emptyForm)
        setModalOpen(true)
    }

    const openEdit = (c: Customer) => {
        setEditCustomer(c)
        setForm({
            customer_name: c.customer_name,
            phone_number: c.phone_number,
            language: c.language,
            salesman_name: c.salesman_name,
            salesman_contact: c.salesman_contact,
            is_active: c.is_active,
            selectedProducts: [],
        })
        setModalOpen(true)
    }

    const addProductRow = () => {
        setForm(f => ({ ...f, selectedProducts: [...f.selectedProducts, { product_id: 0, custom_price: '' }] }))
    }

    const removeProductRow = (idx: number) => {
        setForm(f => ({ ...f, selectedProducts: f.selectedProducts.filter((_, i) => i !== idx) }))
    }

    const updateProductRow = (idx: number, field: 'product_id' | 'custom_price', value: string | number) => {
        setForm(f => {
            const rows = [...f.selectedProducts]
            rows[idx] = { ...rows[idx], [field]: value }
            return { ...f, selectedProducts: rows }
        })
    }

    const handleSave = async () => {
        if (!form.customer_name || !form.phone_number) return toast.error('Name and phone are required')
        setSaving(true)
        try {
            if (editCustomer) {
                const { error } = await supabase.from('customers').update({
                    customer_name: form.customer_name,
                    phone_number: form.phone_number,
                    language: form.language,
                    salesman_name: form.salesman_name,
                    salesman_contact: form.salesman_contact,
                    is_active: form.is_active,
                    updated_at: new Date().toISOString(),
                }).eq('id', editCustomer.id)
                if (error) throw error
                toast.success('Customer updated')
            } else {
                const { data: newCustomer, error } = await supabase.from('customers').insert({
                    customer_name: form.customer_name,
                    phone_number: form.phone_number,
                    language: form.language,
                    salesman_name: form.salesman_name,
                    salesman_contact: form.salesman_contact,
                    is_active: form.is_active,
                }).select().single()
                if (error) throw error

                // Assign selected products
                const validProducts = form.selectedProducts.filter(p => p.product_id > 0)
                if (validProducts.length > 0 && newCustomer) {
                    await supabase.from('customer_products').insert(
                        validProducts.map(p => ({
                            customer_id: newCustomer.id,
                            product_id: p.product_id,
                            is_active: true,
                        }))
                    )
                }
                toast.success('Customer created')
            }
            setModalOpen(false)
            loadAll()
        } catch (err: any) {
            toast.error(err.message)
        } finally {
            setSaving(false)
        }
    }

    const handleToggleActive = async (c: Customer) => {
        const { error } = await supabase.from('customers').update({ is_active: !c.is_active }).eq('id', c.id)
        if (error) return toast.error(error.message)
        toast.success(`Customer ${c.is_active ? 'deactivated' : 'activated'}`)
        loadAll()
    }

    const filtered = customers.filter(c => {
        const matchSearch = c.customer_name.toLowerCase().includes(search.toLowerCase()) ||
            c.phone_number.includes(search)
        const matchFilter = filter === 'all' || (filter === 'active' ? c.is_active : !c.is_active)
        return matchSearch && matchFilter
    })

    return (
        <Layout>
            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div>
                        <h1 className="page-title">Customers</h1>
                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{customers.filter(c => c.is_active).length} active</p>
                    </div>
                    <button onClick={openAdd} className="btn-primary">
                        <Plus size={16} /> Add Customer
                    </button>
                </div>

                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Search by name or phone…"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="input-field pl-9"
                        />
                    </div>
                    <div className="flex rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                        {(['all', 'active', 'inactive'] as const).map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className="px-4 py-2 text-sm font-medium capitalize transition-colors"
                                style={{
                                    backgroundColor: filter === f ? 'var(--forest)' : 'var(--bg-card)',
                                    color: filter === f ? 'white' : 'var(--text-secondary)',
                                }}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Table */}
                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-primary)' }}>
                                    {['Customer', 'Phone', 'Language', 'Salesman', 'Products', 'Status', 'Actions'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i} className="table-row">
                                            {Array.from({ length: 7 }).map((_, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 rounded animate-pulse" style={{ backgroundColor: 'var(--border)', width: '80px' }} />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                                            {search ? 'No customers match your search' : 'No customers yet. Add your first customer!'}
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map(c => (
                                        <tr key={c.id} className="table-row">
                                            <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>{c.customer_name}</td>
                                            <td className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>{c.phone_number}</td>
                                            <td className="px-4 py-3">
                                                <span className="px-2 py-0.5 rounded text-xs" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
                                                    {c.language === 'en' ? '🇬🇧 EN' : '🇶🇦 AR'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{c.salesman_name}</td>
                                            <td className="px-4 py-3">
                                                <span className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
                                                    {c.customer_products?.length ?? 0} products
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${c.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                                                    {c.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1">
                                                    <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors" title="Edit" style={{ color: 'var(--text-secondary)' }}>
                                                        <Edit2 size={14} />
                                                    </button>
                                                    <button onClick={() => router.push(`/customers/${c.id}`)} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors" title="View detail" style={{ color: 'var(--text-secondary)' }}>
                                                        <Eye size={14} />
                                                    </button>
                                                    <button onClick={() => setConfirmToggle(c)} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors" title={c.is_active ? 'Deactivate' : 'Activate'} style={{ color: c.is_active ? '#E67E22' : 'var(--forest)' }}>
                                                        {c.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Add/Edit Modal */}
            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editCustomer ? 'Edit Customer' : 'Add New Customer'} maxWidth="max-w-2xl">
                <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="label">Customer Name *</label>
                            <input className="input-field" placeholder="e.g. Al Hilal Kitchen" value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} />
                        </div>
                        <div>
                            <label className="label">Phone Number *</label>
                            <input className="input-field" placeholder="+97411111111" value={form.phone_number} onChange={e => setForm(f => ({ ...f, phone_number: e.target.value }))} />
                        </div>
                        <div>
                            <label className="label">Language</label>
                            <select className="input-field" value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}>
                                <option value="en">English</option>
                                <option value="ar">Arabic</option>
                            </select>
                        </div>
                        <div>
                            <label className="label">Is Active</label>
                            <div className="flex items-center gap-3 mt-1">
                                <button
                                    type="button"
                                    onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                                    className={`relative w-11 h-6 rounded-full transition-colors ${form.is_active ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                                >
                                    <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow ${form.is_active ? 'left-6' : 'left-1'}`} />
                                </button>
                                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{form.is_active ? 'Active' : 'Inactive'}</span>
                            </div>
                        </div>
                        <div>
                            <label className="label">Salesman Name</label>
                            <input className="input-field" placeholder="Salesman name" value={form.salesman_name} onChange={e => setForm(f => ({ ...f, salesman_name: e.target.value }))} />
                        </div>
                        <div>
                            <label className="label">Salesman Contact</label>
                            <input className="input-field" placeholder="+974..." value={form.salesman_contact} onChange={e => setForm(f => ({ ...f, salesman_contact: e.target.value }))} />
                        </div>
                    </div>

                    {/* Assign Products — only shown when ADDING a new customer */}
                    {!editCustomer && (
                        <div>
                            <div className="flex items-center justify-between mb-2 mt-2">
                                <label className="label mb-0">Assign Products</label>
                                <button type="button" onClick={addProductRow} className="text-xs font-medium flex items-center gap-1" style={{ color: 'var(--forest)' }}>
                                    <Plus size={14} /> Add Product
                                </button>
                            </div>
                            {form.selectedProducts.length === 0 ? (
                                <p className="text-xs py-3 text-center rounded-xl border border-dashed" style={{ color: 'var(--text-muted)', borderColor: 'var(--border)' }}>
                                    No products assigned — click Add Product to assign
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {form.selectedProducts.map((row, idx) => (
                                        <div key={idx} className="flex items-center gap-2">
                                            <select
                                                className="input-field flex-1"
                                                value={row.product_id}
                                                onChange={e => updateProductRow(idx, 'product_id', parseInt(e.target.value))}
                                            >
                                                <option value={0}>Select product…</option>
                                                {productOptions.map(p => (
                                                    <option key={p.id} value={p.id}>{p.product_description}</option>
                                                ))}
                                            </select>
                                            <button type="button" onClick={() => removeProductRow(idx)} style={{ color: '#E74C3C' }}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                                Leave custom price empty to use the default product price. Products can also be managed in the customer detail page.
                            </p>
                        </div>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button onClick={() => setModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
                            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : editCustomer ? 'Save Changes' : 'Create Customer'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Confirm toggle active */}
            <ConfirmDialog
                open={!!confirmToggle}
                onClose={() => setConfirmToggle(null)}
                onConfirm={() => confirmToggle && handleToggleActive(confirmToggle)}
                title={confirmToggle?.is_active ? 'Deactivate Customer?' : 'Activate Customer?'}
                message={`This will ${confirmToggle?.is_active ? 'prevent' : 'allow'} ${confirmToggle?.customer_name} from using the WhatsApp bot.`}
                confirmLabel={confirmToggle?.is_active ? 'Deactivate' : 'Activate'}
                danger={confirmToggle?.is_active}
            />
        </Layout>
    )
}

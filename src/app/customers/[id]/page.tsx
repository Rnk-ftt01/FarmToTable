'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import ConfirmDialog from '@/components/ConfirmDialog'
import StatusBadge from '@/components/StatusBadge'
import { ArrowLeft, Edit2, Plus, Star, Loader2, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'

export default function CustomerDetailPage() {
    const { id } = useParams()
    const router = useRouter()
    const [customer, setCustomer] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [productOptions, setProductOptions] = useState<any[]>([])

    // Edit customer modal
    const [editOpen, setEditOpen] = useState(false)
    const [editForm, setEditForm] = useState<any>({})
    const [saving, setSaving] = useState(false)

    // Assign product modal
    const [assignOpen, setAssignOpen] = useState(false)
    const [assignProductId, setAssignProductId] = useState(0)
    const [confirmRemoveProduct, setConfirmRemoveProduct] = useState<any>(null)
    const [confirmDeleteProduct, setConfirmDeleteProduct] = useState<any>(null)

    // Branch modal
    const [branchOpen, setBranchOpen] = useState(false)
    const [branchName, setBranchName] = useState('')
    const [confirmDeleteBranch, setConfirmDeleteBranch] = useState<any>(null)
    const [togglingBranchId, setTogglingBranchId] = useState<number | null>(null)

    const supabase = getSupabaseClient()

    useEffect(() => { loadCustomer() }, [id])

    const loadCustomer = async () => {
        const { data: custData } = await supabase
            .from('customers')
            .select('*, customer_products(*, products(*, categories(category_name))), customer_branches(*), orders(id, order_number, order_date, status, total_amount)')
            .eq('id', id)
            .single()
        setCustomer(custData)
        setLoading(false)

        // Load all active products (not filtered by assignment — done client-side)
        const { data: prodData } = await supabase
            .from('products')
            .select('id, product_description, unit_price, category')
            .eq('is_active', true)
            .order('category')
        setProductOptions(prodData ?? [])
    }

    const handleEditSave = async () => {
        setSaving(true)
        const { error } = await supabase.from('customers').update({ ...editForm, updated_at: new Date().toISOString() }).eq('id', id)
        setSaving(false)
        if (error) return toast.error(error.message)
        toast.success('Customer updated')
        setEditOpen(false)
        loadCustomer()
    }

    const handleAssignProduct = async () => {
        if (!assignProductId) return toast.error('Select a product')
        const { error } = await supabase.from('customer_products').insert({
            customer_id: id, product_id: assignProductId, is_active: true
        })
        if (error) return toast.error(error.message)
        toast.success('Product assigned')
        setAssignOpen(false)
        setAssignProductId(0)
        loadCustomer()
    }

    // Deactivate (not delete) a customer product assignment
    const handleToggleProduct = async (cp: any) => {
        const { error } = await supabase
            .from('customer_products')
            .update({ is_active: !cp.is_active })
            .eq('id', cp.id)
        if (error) return toast.error(error.message)
        toast.success(cp.is_active ? 'Product deactivated for this customer' : 'Product activated for this customer')
        setConfirmRemoveProduct(null)
        loadCustomer()
    }

    const handleDeleteProduct = async (cpId: number) => {
        const { error } = await supabase
            .from('customer_products')
            .delete()
            .eq('id', cpId)
        if (error) return toast.error(error.message)
        toast.success('Product unassigned')
        setConfirmDeleteProduct(null)
        loadCustomer()
    }

    const handleAddBranch = async () => {
        if (!branchName) return toast.error('Branch name is required')
        const { error } = await supabase.from('customer_branches').insert({ customer_id: id, branch_name: branchName, is_default: false, is_active: true })
        if (error) return toast.error(error.message)
        toast.success('Branch added')
        setBranchOpen(false)
        setBranchName('')
        loadCustomer()
    }

    const handleToggleBranch = async (b: any) => {
        setTogglingBranchId(b.id)
        const { error } = await supabase
            .from('customer_branches')
            .update({ is_active: !b.is_active })
            .eq('id', b.id)
        if (error) {
            toast.error(error.message)
        } else {
            toast.success(`Branch "${b.branch_name}" ${b.is_active ? 'deactivated' : 'activated'}`)
            loadCustomer()
        }
        setTogglingBranchId(null)
    }

    const handleDeleteBranch = async (branchId: number) => {
        const { error } = await supabase.from('customer_branches').delete().eq('id', branchId)
        if (error) return toast.error(error.message)
        toast.success('Branch removed')
        setConfirmDeleteBranch(null)
        loadCustomer()
    }

    const handleSetDefault = async (branchId: number) => {
        await supabase.from('customer_branches').update({ is_default: false }).eq('customer_id', id)
        await supabase.from('customer_branches').update({ is_default: true }).eq('id', branchId)
        toast.success('Default branch updated')
        loadCustomer()
    }

    // Filter available products: exclude already assigned ones
    const assignedProductIds = new Set((customer?.customer_products ?? []).map((cp: any) => cp.product_id))
    const availableProducts = productOptions.filter(p => !assignedProductIds.has(p.id))

    if (loading) return (
        <Layout>
            <div className="flex items-center justify-center h-64">
                <Loader2 size={28} className="animate-spin" style={{ color: 'var(--gold)' }} />
            </div>
        </Layout>
    )

    if (!customer) return (
        <Layout>
            <div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>Customer not found</div>
        </Layout>
    )

    return (
        <Layout>
            <div className="space-y-5">
                {/* Back + header */}
                <div className="flex items-center gap-3">
                    <button onClick={() => router.push('/customers')} className="p-2 rounded-xl transition-colors" style={{ color: 'var(--text-secondary)', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                        <ArrowLeft size={18} />
                    </button>
                    <div className="flex-1">
                        <h1 className="page-title">{customer.customer_name}</h1>
                        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{customer.phone_number}</p>
                    </div>
                    <button onClick={() => { setEditForm({ customer_name: customer.customer_name, phone_number: customer.phone_number, language: customer.language, salesman_name: customer.salesman_name, salesman_contact: customer.salesman_contact, is_active: customer.is_active }); setEditOpen(true) }} className="btn-secondary">
                        <Edit2 size={15} /> Edit
                    </button>
                </div>

                {/* Info card */}
                <div className="card p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {[
                        { label: 'Language', value: customer.language === 'en' ? '🇬🇧 English' : '🇶🇦 Arabic' },
                        { label: 'Salesman', value: customer.salesman_name || '—' },
                        { label: 'Salesman Contact', value: customer.salesman_contact || '—' },
                        { label: 'Status', value: customer.is_active ? '✅ Active' : '❌ Inactive' },
                        { label: 'Member Since', value: format(new Date(customer.created_at), 'dd MMM yyyy') },
                    ].map(item => (
                        <div key={item.label}>
                            <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>{item.label}</p>
                            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{item.value}</p>
                        </div>
                    ))}
                </div>

                {/* Assigned Products */}
                <div className="card overflow-hidden">
                    <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
                        <h3 className="section-title">Assigned Products ({customer.customer_products?.length ?? 0})</h3>
                        <button onClick={() => setAssignOpen(true)} className="btn-primary text-xs py-1.5" disabled={availableProducts.length === 0}>
                            <Plus size={14} /> Assign Product
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-primary)' }}>
                                    {['Product', 'Category', 'UOM', 'Status', 'Action'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {(customer.customer_products ?? []).length === 0 ? (
                                    <tr><td colSpan={5} className="px-4 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No products assigned</td></tr>
                                ) : (
                                    (customer.customer_products ?? []).map((cp: any) => (
                                        <tr key={cp.id} className="table-row" style={{ opacity: cp.is_active ? 1 : 0.5 }}>
                                            <td className="px-4 py-3 font-medium text-xs" style={{ color: 'var(--text-primary)' }}>{cp.products?.product_description}</td>
                                            <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                                                {cp.products?.categories?.category_name || cp.products?.category || '—'}
                                            </td>
                                            <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{cp.products?.uom}</td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2 py-0.5 rounded-full text-xs ${cp.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                                                    {cp.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 flex gap-1">
                                                <button
                                                    onClick={() => setConfirmRemoveProduct(cp)}
                                                    className="p-1.5 rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                                                    style={{ color: cp.is_active ? '#E67E22' : 'var(--forest)' }}
                                                    title={cp.is_active ? 'Deactivate' : 'Activate'}
                                                >
                                                    {cp.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                                                </button>
                                                <button
                                                    onClick={() => setConfirmDeleteProduct(cp)}
                                                    className="p-1.5 rounded-lg transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                                                    style={{ color: '#E74C3C' }}
                                                    title="Delete"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Branches */}
                <div className="card overflow-hidden">
                    <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
                        <h3 className="section-title">Delivery Branches ({customer.customer_branches?.length ?? 0})</h3>
                        <button onClick={() => setBranchOpen(true)} className="btn-primary text-xs py-1.5">
                            <Plus size={14} /> Add Branch
                        </button>
                    </div>
                    {(customer.customer_branches ?? []).length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No branches added yet</p>
                    ) : (
                        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                            {(customer.customer_branches ?? []).map((b: any) => (
                                <div key={b.id} className="px-5 py-3 flex items-center gap-3" style={{ opacity: b.is_active === false ? 0.55 : 1 }}>
                                    <span className="flex-1 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{b.branch_name}</span>
                                    {b.is_default && (
                                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--gold)' }}>Default</span>
                                    )}
                                    {b.is_active === false && (
                                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">Inactive</span>
                                    )}
                                    {/* Set default */}
                                    <button
                                        onClick={() => handleSetDefault(b.id)}
                                        className="p-1.5 rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                                        style={{ color: b.is_default ? 'var(--gold)' : 'var(--text-muted)' }}
                                        title="Set as default"
                                    >
                                        <Star size={14} fill={b.is_default ? 'currentColor' : 'none'} />
                                    </button>
                                    {/* Active toggle */}
                                    <button
                                        onClick={() => handleToggleBranch(b)}
                                        disabled={togglingBranchId === b.id}
                                        className="p-1.5 rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                                        style={{ color: b.is_active === false ? 'var(--forest)' : '#E67E22' }}
                                        title={b.is_active === false ? 'Activate branch' : 'Deactivate branch'}
                                    >
                                        {togglingBranchId === b.id
                                            ? <Loader2 size={14} className="animate-spin" />
                                            : b.is_active === false ? <ToggleLeft size={16} /> : <ToggleRight size={16} />
                                        }
                                    </button>
                                    {/* Delete (permanent) */}
                                    <button
                                        onClick={() => setConfirmDeleteBranch(b)}
                                        className="p-1.5 rounded-lg transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                                        style={{ color: '#E74C3C' }}
                                        title="Delete branch"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Order history */}
                <div className="card overflow-hidden">
                    <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
                        <h3 className="section-title">Order History</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-primary)' }}>
                                    {['Order #', 'Date', 'Status'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {(customer.orders ?? []).length === 0 ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No orders yet</td></tr>
                                ) : (
                                    (customer.orders ?? []).slice(0, 20).map((o: any) => (
                                        <tr key={o.id} className="table-row cursor-pointer" onClick={() => router.push(`/orders/${o.id}`)}>
                                            <td className="px-4 py-3 font-medium text-xs" style={{ color: 'var(--text-primary)' }}>{o.order_number}</td>
                                            <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{o.order_date ? format(new Date(o.order_date), 'dd MMM yyyy') : '—'}</td>
                                            <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Edit customer modal */}
            <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Customer">
                <div className="space-y-3">
                    {[
                        { key: 'customer_name', label: 'Customer Name', type: 'text', placeholder: 'Business name' },
                        { key: 'phone_number', label: 'Phone Number', type: 'text', placeholder: 'e.g. 97411111111 (no + prefix)' },
                        { key: 'salesman_name', label: 'Salesman Name', type: 'text', placeholder: '' },
                        { key: 'salesman_contact', label: 'Salesman Contact', type: 'text', placeholder: 'e.g. 97412345678' },
                    ].map(f => (
                        <div key={f.key}>
                            <label className="label">{f.label}</label>
                            <input className="input-field" type={f.type} placeholder={f.placeholder} value={editForm[f.key] ?? ''} onChange={e => setEditForm((x: any) => ({ ...x, [f.key]: e.target.value }))} />
                        </div>
                    ))}
                    <div>
                        <label className="label">Language</label>
                        <select className="input-field" value={editForm.language ?? 'en'} onChange={e => setEditForm((x: any) => ({ ...x, language: e.target.value }))}>
                            <option value="en">English</option>
                            <option value="ar">Arabic</option>
                        </select>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button onClick={() => setEditOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleEditSave} disabled={saving} className="btn-primary flex-1 justify-center">
                            {saving ? <Loader2 size={16} className="animate-spin" /> : 'Save Changes'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Assign product modal */}
            <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Product">
                <div className="space-y-3">
                    <div>
                        <label className="label">Product *</label>
                        <select className="input-field" value={assignProductId} onChange={e => setAssignProductId(parseInt(e.target.value))}>
                            <option value={0}>Select product…</option>
                            {availableProducts.map((p: any) => <option key={p.id} value={p.id}>{p.product_description}</option>)}
                        </select>
                    </div>
                    {availableProducts.length === 0 && (
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>All active products are already assigned to this customer.</p>
                    )}
                    <div className="flex gap-3 pt-2">
                        <button onClick={() => setAssignOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleAssignProduct} className="btn-primary flex-1 justify-center" disabled={availableProducts.length === 0}>Assign</button>
                    </div>
                </div>
            </Modal>

            {/* Add branch modal */}
            <Modal open={branchOpen} onClose={() => setBranchOpen(false)} title="Add Branch">
                <div className="space-y-3">
                    <div>
                        <label className="label">Branch Name *</label>
                        <input className="input-field" value={branchName} onChange={e => setBranchName(e.target.value)} placeholder="e.g. Main Kitchen, Al Wakra Branch" />
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button onClick={() => setBranchOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleAddBranch} className="btn-primary flex-1 justify-center">Add Branch</button>
                    </div>
                </div>
            </Modal>

            {/* Confirm toggle product */}
            <ConfirmDialog
                open={!!confirmRemoveProduct}
                onClose={() => setConfirmRemoveProduct(null)}
                onConfirm={() => handleToggleProduct(confirmRemoveProduct)}
                title={confirmRemoveProduct?.is_active ? 'Deactivate Product Assignment?' : 'Activate Product Assignment?'}
                message={`${confirmRemoveProduct?.is_active ? 'Deactivate' : 'Activate'} "${confirmRemoveProduct?.products?.product_description}" for this customer?`}
                confirmLabel={confirmRemoveProduct?.is_active ? 'Deactivate' : 'Activate'}
                danger={confirmRemoveProduct?.is_active}
            />

            {/* Confirm delete product */}
            <ConfirmDialog
                open={!!confirmDeleteProduct}
                onClose={() => setConfirmDeleteProduct(null)}
                onConfirm={() => handleDeleteProduct(confirmDeleteProduct?.id)}
                title="Unassign Product?"
                message={`Permanently unassign "${confirmDeleteProduct?.products?.product_description}" from this customer?`}
                confirmLabel="Delete"
                danger
            />

            {/* Confirm delete branch (permanent) */}
            <ConfirmDialog
                open={!!confirmDeleteBranch}
                onClose={() => setConfirmDeleteBranch(null)}
                onConfirm={() => handleDeleteBranch(confirmDeleteBranch?.id)}
                title="Delete Branch?"
                message={`Permanently delete branch "${confirmDeleteBranch?.branch_name}"? This cannot be undone.`}
                confirmLabel="Delete"
                danger
            />
        </Layout>
    )
}

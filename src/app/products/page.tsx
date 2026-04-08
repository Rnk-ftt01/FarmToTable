'use client'

import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Plus, Search, Edit2, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface Category {
    id: number
    category_name: string
}

interface Product {
    id: number
    product_description: string
    category_id: number
    categories: { category_name: string } | null
    uom: string
    unit_price: number
    is_active: boolean
}

const emptyForm = { product_description: '', category_id: 0, uom: '', is_active: true }

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [uoms, setUoms] = useState<string[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [modalOpen, setModalOpen] = useState(false)
    const [editProduct, setEditProduct] = useState<Product | null>(null)
    const [form, setForm] = useState(emptyForm)
    const [saving, setSaving] = useState(false)
    const [confirmToggle, setConfirmToggle] = useState<Product | null>(null)
    const supabase = getSupabaseClient()

    useEffect(() => { load() }, [])

    const load = async () => {
        const [{ data: prodData }, { data: catData }] = await Promise.all([
            supabase.from('products').select('*, categories(category_name)').order('category_id'),
            supabase.from('categories').select('id, category_name').eq('is_active', true).order('category_name'),
        ])
        setProducts(prodData ?? [])
        setCategories(catData ?? [])
        const uomList = Array.from(new Set((prodData ?? []).map((p: Product) => p.uom).filter(Boolean)))
        setUoms(uomList)
        setLoading(false)
    }

    const openAdd = () => { setEditProduct(null); setForm(emptyForm); setModalOpen(true) }
    const openEdit = (p: Product) => {
        setEditProduct(p)
        setForm({ product_description: p.product_description, category_id: p.category_id, uom: p.uom, is_active: p.is_active })
        setModalOpen(true)
    }

    const handleSave = async () => {
        if (!form.product_description || !form.category_id || !form.uom) return toast.error('All fields are required')
        setSaving(true)
        const categoryName = categories.find(c => c.id === form.category_id)?.category_name || ''
        const payload = {
            product_description: form.product_description,
            category_id: form.category_id,
            category: categoryName,
            uom: form.uom,
            is_active: form.is_active
        }
        const { error } = editProduct
            ? await supabase.from('products').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editProduct.id)
            : await supabase.from('products').insert(payload)
        setSaving(false)
        if (error) return toast.error(error.message)
        toast.success(editProduct ? 'Product updated' : 'Product created')
        setModalOpen(false)
        load()
    }

    const handleToggle = async (p: Product) => {
        const { error } = await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id)
        if (error) return toast.error(error.message)
        toast.success(`Product ${p.is_active ? 'deactivated' : 'activated'}`)
        load()
    }

    const filtered = products.filter(p => {
        const catName = p.categories?.category_name ?? ''
        const matchSearch = p.product_description.toLowerCase().includes(search.toLowerCase()) || catName.toLowerCase().includes(search.toLowerCase())
        const matchCat = categoryFilter === 'all' || String(p.category_id) === categoryFilter
        return matchSearch && matchCat
    })

    return (
        <Layout>
            <div className="space-y-5">
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div>
                        <h1 className="page-title">Products</h1>
                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{products.filter(p => p.is_active).length} active</p>
                    </div>
                    <button onClick={openAdd} className="btn-primary">
                        <Plus size={16} /> Add Product
                    </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                        <input type="text" placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-9" />
                    </div>
                    <select
                        className="input-field sm:w-48"
                        style={{ paddingRight: '2.25rem' }}
                        value={categoryFilter}
                        onChange={e => setCategoryFilter(e.target.value)}
                    >
                        <option value="all">All Categories</option>
                        {categories.map(c => <option key={c.id} value={String(c.id)}>{c.category_name}</option>)}
                    </select>
                </div>

                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-primary)' }}>
                                    {['Product', 'Category', 'UOM', 'Status', 'Actions'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="table-row">
                                        {Array.from({ length: 5 }).map((_, j) => (
                                            <td key={j} className="px-4 py-3"><div className="h-4 rounded animate-pulse" style={{ backgroundColor: 'var(--border)', width: '80px' }} /></td>
                                        ))}
                                    </tr>
                                )) : filtered.length === 0 ? (
                                    <tr><td colSpan={5} className="px-4 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No products found</td></tr>
                                ) : filtered.map(p => (
                                    <tr key={p.id} className="table-row">
                                        <td className="px-4 py-3 font-medium text-xs max-w-xs" style={{ color: 'var(--text-primary)' }}>{p.product_description}</td>
                                        <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-xs" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>{p.categories?.category_name ?? '—'}</span></td>
                                        <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{p.uom}</td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${p.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                                                {p.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1">
                                                <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors" style={{ color: 'var(--text-secondary)' }}><Edit2 size={14} /></button>
                                                <button onClick={() => setConfirmToggle(p)} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors" style={{ color: p.is_active ? '#E67E22' : 'var(--forest)' }}>
                                                    {p.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Add/Edit modal */}
            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editProduct ? 'Edit Product' : 'Add Product'}>
                <div className="space-y-3">
                    <div>
                        <label className="label">Product Description *</label>
                        <input className="input-field" value={form.product_description} onChange={e => setForm(f => ({ ...f, product_description: e.target.value }))} placeholder="e.g. FTT CHILLED Whole Chicken 1000g" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="label">Category *</label>
                            <select
                                className="input-field"
                                style={{ paddingRight: '2.25rem' }}
                                value={form.category_id}
                                onChange={e => setForm(f => ({ ...f, category_id: parseInt(e.target.value) }))}
                            >
                                <option value={0}>Select category…</option>
                                {categories.map(c => <option key={c.id} value={c.id}>{c.category_name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="label">UOM *</label>
                            <input className="input-field" list="uom-list" value={form.uom} onChange={e => setForm(f => ({ ...f, uom: e.target.value }))} placeholder="e.g. KG" />
                            <datalist id="uom-list">{uoms.map(u => <option key={u} value={u} />)}</datalist>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2 sm:col-span-1">
                            <label className="label">Is Active</label>
                            <div className="flex items-center gap-3 mt-2">
                                <button type="button" onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))} className={`relative w-11 h-6 rounded-full transition-colors ${form.is_active ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                                    <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow ${form.is_active ? 'left-6' : 'left-1'}`} />
                                </button>
                                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{form.is_active ? 'Active' : 'Inactive'}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button onClick={() => setModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
                            {saving ? <Loader2 size={16} className="animate-spin" /> : editProduct ? 'Save Changes' : 'Create Product'}
                        </button>
                    </div>
                </div>
            </Modal>

            <ConfirmDialog
                open={!!confirmToggle}
                onClose={() => setConfirmToggle(null)}
                onConfirm={() => confirmToggle && handleToggle(confirmToggle)}
                title={confirmToggle?.is_active ? 'Deactivate Product?' : 'Activate Product?'}
                message={`This will ${confirmToggle?.is_active ? 'hide' : 'enable'} "${confirmToggle?.product_description}" for customers.`}
                confirmLabel={confirmToggle?.is_active ? 'Deactivate' : 'Activate'}
                danger={confirmToggle?.is_active}
            />
        </Layout>
    )
}

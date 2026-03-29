'use client'

import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import ConfirmDialog from '@/components/ConfirmDialog'
import { Plus, Edit2, ToggleLeft, ToggleRight, Loader2, Tag } from 'lucide-react'
import { toast } from 'sonner'

interface Category {
    id: number
    category_name: string
    is_active: boolean
    created_at: string
    product_count?: number
}

export default function CategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([])
    const [loading, setLoading] = useState(true)
    const [modalOpen, setModalOpen] = useState(false)
    const [editCategory, setEditCategory] = useState<Category | null>(null)
    const [formName, setFormName] = useState('')
    const [saving, setSaving] = useState(false)
    const [confirmToggle, setConfirmToggle] = useState<Category | null>(null)
    const supabase = getSupabaseClient()

    useEffect(() => { load() }, [])

    const load = async () => {
        // Fetch categories with a count of products per category
        const { data: catData } = await supabase
            .from('categories')
            .select('*')
            .order('category_name')

        if (!catData) { setLoading(false); return }

        // Fetch product counts grouped by category_id
        const { data: countData } = await supabase
            .from('products')
            .select('category_id')

        const countMap: Record<number, number> = {}
            ; (countData ?? []).forEach((p: { category_id: number }) => {
                countMap[p.category_id] = (countMap[p.category_id] ?? 0) + 1
            })

        const enriched = catData.map(c => ({ ...c, product_count: countMap[c.id] ?? 0 }))
        setCategories(enriched)
        setLoading(false)
    }

    const openAdd = () => { setEditCategory(null); setFormName(''); setModalOpen(true) }
    const openEdit = (c: Category) => { setEditCategory(c); setFormName(c.category_name); setModalOpen(true) }

    const handleSave = async () => {
        if (!formName.trim()) return toast.error('Category name is required')
        setSaving(true)
        const { error } = editCategory
            ? await supabase.from('categories').update({ category_name: formName.trim(), updated_at: new Date().toISOString() }).eq('id', editCategory.id)
            : await supabase.from('categories').insert({ category_name: formName.trim(), is_active: true })
        setSaving(false)
        if (error) return toast.error(error.message)
        toast.success(editCategory ? 'Category updated' : 'Category created')
        setModalOpen(false)
        load()
    }

    const handleToggle = async (c: Category) => {
        const newActive = !c.is_active

        // Update the category itself
        const { error: catError } = await supabase
            .from('categories')
            .update({ is_active: newActive, updated_at: new Date().toISOString() })
            .eq('id', c.id)
        if (catError) return toast.error(catError.message)

        // If deactivating, also deactivate all products in this category
        if (!newActive) {
            const { error: prodError } = await supabase
                .from('products')
                .update({ is_active: false, updated_at: new Date().toISOString() })
                .eq('category_id', c.id)
            if (prodError) return toast.error(prodError.message)
        }

        toast.success(
            newActive
                ? `Category "${c.category_name}" activated`
                : `Category "${c.category_name}" deactivated — all its products have been hidden`
        )
        setConfirmToggle(null)
        load()
    }

    return (
        <Layout>
            <div className="space-y-5">
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div>
                        <h1 className="page-title">Categories</h1>
                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {categories.filter(c => c.is_active).length} active · {categories.length} total
                        </p>
                    </div>
                    <button onClick={openAdd} className="btn-primary">
                        <Plus size={16} /> Add Category
                    </button>
                </div>

                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-primary)' }}>
                                    {['Category Name', 'Status', 'Products', 'Actions'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="table-row">
                                        {Array.from({ length: 4 }).map((_, j) => (
                                            <td key={j} className="px-4 py-3">
                                                <div className="h-4 rounded animate-pulse" style={{ backgroundColor: 'var(--border)', width: '80px' }} />
                                            </td>
                                        ))}
                                    </tr>
                                )) : categories.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-10 text-center" style={{ color: 'var(--text-muted)' }}>
                                            <div className="flex flex-col items-center gap-2">
                                                <Tag size={32} style={{ color: 'var(--border)' }} />
                                                <span className="text-sm">No categories yet. Add your first category!</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : categories.map(c => (
                                    <tr key={c.id} className="table-row">
                                        <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                                            <div className="flex items-center gap-2">
                                                <Tag size={14} style={{ color: 'var(--text-muted)' }} />
                                                {c.category_name}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${c.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                                                {c.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-xs font-medium" style={{ color: 'var(--gold)' }}>
                                                {c.product_count ?? 0} {(c.product_count ?? 0) === 1 ? 'product' : 'products'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => openEdit(c)}
                                                    className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                                    style={{ color: 'var(--text-secondary)' }}
                                                    title="Edit category"
                                                >
                                                    <Edit2 size={14} />
                                                </button>
                                                <button
                                                    onClick={() => setConfirmToggle(c)}
                                                    className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                                                    style={{ color: c.is_active ? '#E67E22' : 'var(--forest)' }}
                                                    title={c.is_active ? 'Deactivate' : 'Activate'}
                                                >
                                                    {c.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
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

            {/* Add / Edit Modal */}
            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editCategory ? 'Edit Category' : 'Add Category'}>
                <div className="space-y-4">
                    <div>
                        <label className="label">Category Name *</label>
                        <input
                            className="input-field"
                            value={formName}
                            onChange={e => setFormName(e.target.value)}
                            placeholder="e.g. Whole Chicken"
                            onKeyDown={e => e.key === 'Enter' && handleSave()}
                            autoFocus
                        />
                    </div>
                    <div className="flex gap-3 pt-1">
                        <button onClick={() => setModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
                            {saving ? <Loader2 size={16} className="animate-spin" /> : editCategory ? 'Save Changes' : 'Create Category'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Confirm Toggle */}
            <ConfirmDialog
                open={!!confirmToggle}
                onClose={() => setConfirmToggle(null)}
                onConfirm={() => confirmToggle && handleToggle(confirmToggle)}
                title={confirmToggle?.is_active ? 'Deactivate Category?' : 'Activate Category?'}
                message={
                    confirmToggle?.is_active
                        ? `Deactivating "${confirmToggle?.category_name}" will hide all products in this category from the bot. It will also be removed from the category dropdown in Products.`
                        : `Activating "${confirmToggle?.category_name}" will make it visible in the bot and available in the Products dropdown.`
                }
                confirmLabel={confirmToggle?.is_active ? 'Deactivate' : 'Activate'}
                danger={confirmToggle?.is_active}
            />
        </Layout>
    )
}

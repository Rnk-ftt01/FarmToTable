'use client'

import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import { Save, Loader2, RotateCcw, Plus, ToggleLeft, ToggleRight, Hash, Type } from 'lucide-react'
import { toast } from 'sonner'

interface ConfigItem {
    id: string
    config_key: string
    config_value_en: string
    config_value_ar: string
    description: string
    is_active: boolean
}

// Keys that should render as number inputs
const NUMBER_KEYS = ['min_lead_days', 'order_cutoff_hour', 'cancellation_cutoff_hour']

const emptyNewConfig = { config_key: '', config_value_en: '', config_value_ar: '', description: '' }

export default function BotSettingsPage() {
    const [configs, setConfigs] = useState<ConfigItem[]>([])
    const [loading, setLoading] = useState(true)
    const [savingKey, setSavingKey] = useState<string | null>(null)
    const [togglingKey, setTogglingKey] = useState<string | null>(null)
    const [showInactive, setShowInactive] = useState(false)
    const [addModalOpen, setAddModalOpen] = useState(false)
    const [newConfig, setNewConfig] = useState(emptyNewConfig)
    const [addSaving, setAddSaving] = useState(false)
    const supabase = getSupabaseClient()

    useEffect(() => { loadConfigs() }, [])

    const loadConfigs = async () => {
        setLoading(true)
        const { data, error } = await supabase
            .from('bot_config')
            .select('id, config_key, config_value_en, config_value_ar, description, is_active')
            .order('config_key')

        if (error) {
            toast.error(error.message)
        } else {
            setConfigs(data ?? [])
        }
        setLoading(false)
    }

    const handleValueChange = (key: string, field: 'config_value_en' | 'config_value_ar', value: string) => {
        setConfigs(prev => prev.map(item =>
            item.config_key === key ? { ...item, [field]: value } : item
        ))
    }

    const saveConfig = async (item: ConfigItem) => {
        setSavingKey(item.config_key)
        const { error } = await supabase
            .from('bot_config')
            .update({
                config_value_en: item.config_value_en,
                config_value_ar: item.config_value_ar,
            })
            .eq('config_key', item.config_key)

        if (error) {
            toast.error(error.message)
        } else {
            toast.success(`"${item.config_key}" saved`)
        }
        setSavingKey(null)
    }

    const toggleActive = async (item: ConfigItem) => {
        setTogglingKey(item.config_key)
        const { error } = await supabase
            .from('bot_config')
            .update({ is_active: !item.is_active })
            .eq('config_key', item.config_key)

        if (error) {
            toast.error(error.message)
        } else {
            setConfigs(prev => prev.map(c =>
                c.config_key === item.config_key ? { ...c, is_active: !c.is_active } : c
            ))
            toast.success(`"${item.config_key}" ${!item.is_active ? 'activated' : 'deactivated'}`)
        }
        setTogglingKey(null)
    }

    const handleAddConfig = async () => {
        if (!newConfig.config_key.trim() || !newConfig.config_value_en.trim()) {
            return toast.error('Key and English value are required')
        }
        setAddSaving(true)
        const { error } = await supabase.from('bot_config').insert({
            config_key: newConfig.config_key.trim().toLowerCase().replace(/\s+/g, '_'),
            config_value_en: newConfig.config_value_en.trim(),
            config_value_ar: newConfig.config_value_ar.trim(),
            description: newConfig.description.trim(),
            is_active: true,
        })
        setAddSaving(false)
        if (error) return toast.error(error.message)
        toast.success('New config key added')
        setAddModalOpen(false)
        setNewConfig(emptyNewConfig)
        loadConfigs()
    }

    const isNumber = (key: string) => NUMBER_KEYS.includes(key)

    const visibleConfigs = showInactive ? configs : configs.filter(c => c.is_active)
    const inactiveCount = configs.filter(c => !c.is_active).length

    return (
        <Layout>
            <div className="space-y-6 max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div>
                        <h1 className="page-title">Bot Configuration</h1>
                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            Business rules, timing settings, and company info used by the WhatsApp bot.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={loadConfigs} className="btn-secondary">
                            <RotateCcw size={15} /> Refresh
                        </button>
                        <button onClick={() => setAddModalOpen(true)} className="btn-primary">
                            <Plus size={15} /> Add Config
                        </button>
                    </div>
                </div>

                {/* Show inactive toggle */}
                {inactiveCount > 0 && (
                    <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                        <button
                            onClick={() => setShowInactive(v => !v)}
                            className="flex items-center gap-1.5 underline underline-offset-2"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            {showInactive ? 'Hide' : 'Show'} {inactiveCount} inactive {inactiveCount === 1 ? 'key' : 'keys'}
                        </button>
                    </div>
                )}

                {/* Config list */}
                {loading ? (
                    <div className="space-y-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="card p-5 animate-pulse">
                                <div className="h-4 rounded w-1/4 mb-3" style={{ backgroundColor: 'var(--border)' }} />
                                <div className="h-10 rounded" style={{ backgroundColor: 'var(--border)' }} />
                            </div>
                        ))}
                    </div>
                ) : visibleConfigs.length === 0 ? (
                    <div className="card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                        No config keys found. Add one using the button above.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {visibleConfigs.map((item) => (
                            <div
                                key={item.config_key}
                                className="card overflow-hidden"
                                style={{ opacity: item.is_active ? 1 : 0.6 }}
                            >
                                {/* Card header */}
                                <div
                                    className="px-5 py-3 flex items-center justify-between border-b"
                                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span
                                            className="p-1 rounded"
                                            style={{ backgroundColor: isNumber(item.config_key) ? 'rgba(212,175,55,0.15)' : 'rgba(27,79,42,0.15)', color: isNumber(item.config_key) ? 'var(--gold)' : 'var(--forest)' }}
                                        >
                                            {isNumber(item.config_key) ? <Hash size={13} /> : <Type size={13} />}
                                        </span>
                                        <div className="min-w-0">
                                            <code className="text-xs font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
                                                {item.config_key}
                                            </code>
                                            {item.description && (
                                                <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 ml-4">
                                        <span
                                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.is_active
                                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                                                }`}
                                        >
                                            {item.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                        <button
                                            onClick={() => toggleActive(item)}
                                            disabled={togglingKey === item.config_key}
                                            className="p-1 rounded transition-colors"
                                            title={item.is_active ? 'Deactivate' : 'Activate'}
                                            style={{ color: item.is_active ? '#E67E22' : 'var(--forest)' }}
                                        >
                                            {togglingKey === item.config_key
                                                ? <Loader2 size={16} className="animate-spin" />
                                                : item.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />
                                            }
                                        </button>
                                    </div>
                                </div>

                                {/* Input fields */}
                                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-medium uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                                            English Value 🇬🇧
                                        </label>
                                        <input
                                            type={isNumber(item.config_key) ? 'number' : 'text'}
                                            className="input-field"
                                            value={item.config_value_en}
                                            onChange={e => handleValueChange(item.config_key, 'config_value_en', e.target.value)}
                                            placeholder={isNumber(item.config_key) ? 'Number...' : 'English value...'}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-medium uppercase tracking-widest block text-right" style={{ color: 'var(--text-muted)' }}>
                                            Arabic Value 🇶🇦
                                        </label>
                                        <input
                                            dir="rtl"
                                            type={isNumber(item.config_key) ? 'number' : 'text'}
                                            className="input-field"
                                            value={item.config_value_ar}
                                            onChange={e => handleValueChange(item.config_key, 'config_value_ar', e.target.value)}
                                            placeholder={isNumber(item.config_key) ? 'رقم...' : 'القيمة بالعربية...'}
                                        />
                                    </div>
                                </div>

                                {/* Footer with save */}
                                <div
                                    className="px-5 py-3 border-t flex justify-end"
                                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}
                                >
                                    <button
                                        onClick={() => saveConfig(item)}
                                        disabled={savingKey === item.config_key}
                                        className="btn-primary text-xs py-1.5"
                                    >
                                        {savingKey === item.config_key
                                            ? <><Loader2 size={13} className="animate-spin" /> Saving…</>
                                            : <><Save size={13} /> Save</>
                                        }
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add New Config Modal */}
            <Modal open={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add New Config Key">
                <div className="space-y-4">
                    <div>
                        <label className="label">Config Key * <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>(snake_case, e.g. store_hours)</span></label>
                        <input
                            className="input-field font-mono"
                            placeholder="e.g. store_hours"
                            value={newConfig.config_key}
                            onChange={e => setNewConfig(c => ({ ...c, config_key: e.target.value }))}
                        />
                    </div>
                    <div>
                        <label className="label">Description</label>
                        <input
                            className="input-field"
                            placeholder="What does this setting control?"
                            value={newConfig.description}
                            onChange={e => setNewConfig(c => ({ ...c, description: e.target.value }))}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="label">English Value * 🇬🇧</label>
                            <input
                                className="input-field"
                                placeholder="English value"
                                value={newConfig.config_value_en}
                                onChange={e => setNewConfig(c => ({ ...c, config_value_en: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="label text-right block">Arabic Value 🇶🇦</label>
                            <input
                                dir="rtl"
                                className="input-field"
                                placeholder="القيمة بالعربية"
                                value={newConfig.config_value_ar}
                                onChange={e => setNewConfig(c => ({ ...c, config_value_ar: e.target.value }))}
                            />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-1">
                        <button onClick={() => setAddModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                        <button onClick={handleAddConfig} disabled={addSaving} className="btn-primary flex-1 justify-center">
                            {addSaving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : <><Plus size={15} /> Add Config</>}
                        </button>
                    </div>
                </div>
            </Modal>
        </Layout>
    )
}

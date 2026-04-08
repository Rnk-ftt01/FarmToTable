'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import StatusBadge from '@/components/StatusBadge'
import { ArrowLeft, Download, Printer, Loader2, Save } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import dynamic from 'next/dynamic'

const OrderPrintTemplate = dynamic(() => import('@/components/OrderPrintTemplate'), { ssr: false })

export default function OrderDetailPage() {
    const { id } = useParams()
    const router = useRouter()
    const [order, setOrder] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)
    const [newStatus, setNewStatus] = useState('')
    const supabase = getSupabaseClient()

    useEffect(() => {
        loadOrder()
    }, [id])

    const loadOrder = async () => {
        const { data, error } = await supabase
            .from('orders')
            .select('*, customers(*), customer_branches(*), order_items(*, products(*, categories(category_name)))')
            .eq('id', id)
            .single()

        if (error) {
            toast.error(error.message)
            router.push('/orders')
        } else {
            setOrder(data)
            setNewStatus(data.status)
        }
        setLoading(false)
    }

    const handleUpdateStatus = async () => {
        setUpdating(true)
        const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', id)
        if (error) {
            toast.error(error.message)
        } else {
            toast.success('Order status updated')
            loadOrder()
        }
        setUpdating(false)
    }

    const exportPDF = async () => {
        try {
            console.log('Starting PDF Export...')
            const element = document.getElementById('print-order-content')
            if (!element) {
                toast.error('Print template not found')
                return
            }

            toast.info('Preparing high-quality PDF...')

            // Import html2canvas dynamically to avoid SSR/Initial Load issues
            const html2canvas = (await import('html2canvas')).default

            // Temporarily make it visible for capture (it's hidden by CSS print:block)
            const originalStyle = element.style.display
            element.style.display = 'block'
            element.style.visibility = 'visible'
            element.style.position = 'fixed'
            element.style.left = '-9999px'
            element.style.top = '0'

            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                windowWidth: 800
            })

            // Restore styles
            element.style.display = originalStyle
            element.style.visibility = ''
            element.style.position = ''
            element.style.left = ''
            element.style.top = ''

            const imgData = canvas.toDataURL('image/png')
            const pdf = new jsPDF('p', 'mm', 'a4')
            const pdfWidth = pdf.internal.pageSize.getWidth()
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
            pdf.save(`production_order_${order.order_number}.pdf`)
            toast.success('PDF exported successfully')
            console.log('PDF Export Complete')
        } catch (error: any) {
            console.error('PDF Export Error:', error)
            toast.error('Failed to export PDF: ' + error.message)
        }
    }

    if (loading) return (
        <Layout>
            <div className="flex items-center justify-center h-64">
                <Loader2 size={28} className="animate-spin text-gold" />
            </div>
        </Layout>
    )

    return (
        <Layout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push('/orders')}
                            className="p-2 rounded-xl border border-border bg-card text-secondary hover:bg-primary transition-colors"
                        >
                            <ArrowLeft size={18} />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="page-title">{order.order_number}</h1>
                                <StatusBadge status={order.status} />
                            </div>
                            <p className="text-sm text-muted">{order.customers?.customer_name}</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={exportPDF} className="btn-secondary">
                            <Download size={16} /> Export PDF
                        </button>
                        <button onClick={() => window.print()} className="btn-secondary hidden sm:flex">
                            <Printer size={16} /> Print
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main info */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Delivery Info */}
                        <div className="card p-6">
                            <h3 className="section-title mb-4">Delivery & Details</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                <div>
                                    <label className="text-xs font-medium text-muted uppercase tracking-wide">Branch</label>
                                    <p className="text-sm font-medium text-primary mt-1">{order.customer_branches?.branch_name || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-muted uppercase tracking-wide">Type</label>
                                    <p className="text-sm font-medium text-primary mt-1 capitalize">{order.delivery_type?.replace('_', ' ') || '—'}</p>
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-muted uppercase tracking-wide">Delivery Date</label>
                                    <p className="text-sm font-medium text-primary mt-1">{order.delivery_date || '—'}</p>
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-muted uppercase tracking-wide">LPO Number</label>
                                    <p className="text-sm font-medium text-primary mt-1">{order.customer_lpo_number || 'N/A'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Items Table */}
                        <div className="card overflow-hidden">
                            <div className="px-6 py-4 border-b border-border">
                                <h3 className="section-title">Order Items</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-primary">
                                            {['Product', 'Category', 'Qty'].map(h => (
                                                <th key={h} className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {order.order_items.map((item: any) => (
                                            <tr key={item.id} className="table-row">
                                                <td className="px-6 py-4 font-medium text-primary text-sm">{item.products?.product_description}</td>
                                                <td className="px-6 py-4 font-medium text-primary text-sm">{item.products?.categories?.category_name || item.products?.category || '—'}</td>
                                                <td className="px-6 py-4 text-center font-medium text-primary text-sm">{item.quantity} {item.products?.uom}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    {/* Footer removed for pricing hidden */}
                                </table>
                            </div>
                        </div>

                        {/* Remarks */}
                        <div className="card p-6">
                            <h3 className="section-title mb-2">Special Remarks</h3>
                            <p className="text-sm text-secondary bg-primary/30 p-4 rounded-xl italic">
                                {order.special_remarks || 'No special remarks for this order.'}
                            </p>
                        </div>
                    </div>

                    {/* Sidebar / Status Update */}
                    <div className="space-y-6">
                        <div className="card p-6 sticky top-6">
                            <h3 className="section-title mb-4">Update Order Status</h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="label">Current Status</label>
                                    <select
                                        className="input-field mt-1"
                                        value={newStatus}
                                        onChange={e => setNewStatus(e.target.value)}
                                    >
                                        <option value="draft">Draft</option>
                                        <option value="awaiting_confirmation">Awaiting Confirmation</option>
                                        <option value="confirmed">Confirmed</option>
                                        <option value="production_sent">Production Sent</option>
                                        <option value="completed">Completed</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                </div>
                                <button
                                    onClick={handleUpdateStatus}
                                    disabled={updating || newStatus === order.status}
                                    className="btn-primary w-full justify-center disabled:opacity-50"
                                >
                                    {updating ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                    Save Status
                                </button>
                            </div>

                            <div className="mt-8 border-t border-border pt-6 space-y-4">
                                <div>
                                    <label className="text-xs font-medium text-muted uppercase tracking-wide">Customer Language</label>
                                    <p className="text-sm mt-1">{order.customers?.language === 'ar' ? 'Arabic 🇶🇦' : 'English 🇬🇧'}</p>
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-muted uppercase tracking-wide">WhatsApp Bot Link</label>
                                    <p className="text-sm mt-1 font-mono text-gold underline">
                                        wa.me/{order.customers?.phone_number?.replace('+', '')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Print Template - Hidden from UI, visible for Print/Capture */}
                <OrderPrintTemplate order={order} />
            </div>
        </Layout>
    )
}

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import StatusBadge from '@/components/StatusBadge'
import { Search, Filter, Download, Calendar, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns'
import { toast } from 'sonner'

export default function OrdersPage() {
    const router = useRouter()
    const [orders, setOrders] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [dateRange, setDateRange] = useState('all')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [page, setPage] = useState(0)
    const [totalCount, setTotalCount] = useState(0)
    const pageSize = 25
    const supabase = getSupabaseClient()

    useEffect(() => {
        loadOrders()
    }, [statusFilter, dateRange, startDate, endDate, page])

    const loadOrders = async () => {
        setLoading(true)
        let query = supabase
            .from('orders')
            .select('*, customers(customer_name), customer_branches(branch_name)', { count: 'exact' })
            .order('order_date', { ascending: false })
            .range(page * pageSize, (page + 1) * pageSize - 1)

        if (statusFilter !== 'all') {
            query = query.eq('status', statusFilter)
        }

        if (dateRange !== 'all') {
            let start, end
            const now = new Date()
            if (dateRange === 'today') {
                start = startOfDay(now)
                end = endOfDay(now)
            } else if (dateRange === 'week') {
                start = startOfWeek(now)
                end = endOfWeek(now)
            } else if (dateRange === 'month') {
                start = startOfMonth(now)
                end = endOfMonth(now)
            } else if (dateRange === 'custom') {
                if (startDate) start = new Date(startDate)
                if (endDate) end = new Date(endDate)
            }

            if (start) query = query.gte('order_date', start.toISOString())
            if (end) query = query.lte('order_date', end.toISOString())
        }

        const { data, count, error } = await query
        if (error) {
            toast.error(error.message)
        } else {
            setOrders(data ?? [])
            setTotalCount(count ?? 0)
        }
        setLoading(false)
    }

    const exportCSV = async () => {
        // For CSV export, we fetch all filtered results (not just current page)
        toast.info('Preparing CSV export...')
        let query = supabase
            .from('orders')
            .select('order_number, customers(customer_name), customer_branches(branch_name), order_date, delivery_date, status')
            .order('order_date', { ascending: false })

        if (statusFilter !== 'all') query = query.eq('status', statusFilter)
        // ... apply same date filters ...

        const { data } = await query
        if (!data) return

        const headers = ['Order #', 'Customer', 'Branch', 'Order Date', 'Delivery Date', 'Status']
        const csvContent = [
            headers.join(','),
            ...data.map((o: any) => [
                o.order_number,
                `"${o.customers?.customer_name ?? ''}"`,
                `"${o.customer_branches?.branch_name ?? ''}"`,
                o.order_date ? format(new Date(o.order_date), 'yyyy-MM-dd HH:mm') : '',
                o.delivery_date ?? '',
                o.status
            ].join(','))
        ].join('\n')

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        const url = URL.createObjectURL(blob)
        link.setAttribute('href', url)
        link.setAttribute('download', `orders_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`)
        link.style.visibility = 'hidden'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const filtered = orders.filter(o =>
        o.order_number.toLowerCase().includes(search.toLowerCase()) ||
        o.customers?.customer_name.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <Layout>
            <div className="space-y-5">
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <h1 className="page-title">Orders</h1>
                    <button onClick={exportCSV} className="btn-secondary">
                        <Download size={16} /> Export CSV
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="relative md:col-span-2">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                            type="text"
                            placeholder="Search order # or customer…"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="input-field pl-9"
                        />
                    </div>
                    <select className="input-field" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                        <option value="all">All Statuses</option>
                        <option value="draft">Draft</option>
                        <option value="awaiting_confirmation">Awaiting Confirmation</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="production_sent">Production Sent</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                    <select className="input-field" value={dateRange} onChange={e => setDateRange(e.target.value)}>
                        <option value="all">All Time</option>
                        <option value="today">Today</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="custom">Custom Range</option>
                    </select>
                </div>

                {dateRange === 'custom' && (
                    <div className="flex flex-col sm:flex-row gap-3 animate-fade-in">
                        <div className="flex items-center gap-2">
                            <label className="text-xs font-medium text-secondary">From:</label>
                            <input type="date" className="input-field" value={startDate} onChange={e => setStartDate(e.target.value)} />
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-xs font-medium text-secondary">To:</label>
                            <input type="date" className="input-field" value={endDate} onChange={e => setEndDate(e.target.value)} />
                        </div>
                    </div>
                )}

                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-primary">
                                    {['Order #', 'Customer', 'Branch', 'Date', 'Delivery', 'Status'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 10 }).map((_, i) => (
                                        <tr key={i} className="table-row">
                                            {Array.from({ length: 6 }).map((_, j) => (
                                                <td key={j} className="px-4 py-4">
                                                    <div className="h-4 rounded animate-pulse bg-border w-24" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-20 text-center text-muted">No orders found</td>
                                    </tr>
                                ) : (
                                    filtered.map(order => (
                                        <tr
                                            key={order.id}
                                            className="table-row cursor-pointer"
                                            onClick={() => router.push(`/orders/${order.id}`)}
                                        >
                                            <td className="px-4 py-4 font-medium text-primary">{order.order_number}</td>
                                            <td className="px-4 py-4 text-secondary">{order.customers?.customer_name}</td>
                                            <td className="px-4 py-4 text-secondary text-xs">{order.customer_branches?.branch_name}</td>
                                            <td className="px-4 py-4 text-muted text-xs">
                                                {order.order_date ? format(new Date(order.order_date), 'dd MMM yyyy') : '—'}
                                            </td>
                                            <td className="px-4 py-4 text-muted text-xs">{order.delivery_date ?? '—'}</td>
                                            <td className="px-4 py-4"><StatusBadge status={order.status} /></td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="px-4 py-3 border-t flex items-center justify-between bg-card text-xs text-secondary">
                        <div>
                            Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, totalCount)} of {totalCount} orders
                        </div>
                        <div className="flex gap-2">
                            <button
                                disabled={page === 0}
                                onClick={() => setPage(p => p - 1)}
                                className="p-1 px-2 rounded-lg border border-border bg-input disabled:opacity-50"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <button
                                disabled={(page + 1) * pageSize >= totalCount}
                                onClick={() => setPage(p => p + 1)}
                                className="p-1 px-2 rounded-lg border border-border bg-input disabled:opacity-50"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase'
import Layout from '@/components/Layout'
import StatsCard from '@/components/StatsCard'
import StatusBadge from '@/components/StatusBadge'
import { Users, Package, ShoppingCart, Clock, TrendingUp } from 'lucide-react'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts'
import { format, subDays, startOfDay } from 'date-fns'

const STATUS_COLORS: Record<string, string> = {
    draft: '#6B7280', awaiting_confirmation: '#3B82F6', confirmed: '#10B981',
    production_sent: '#8B5CF6', completed: '#065F46', cancelled: '#EF4444',
}

export default function DashboardPage() {
    const router = useRouter()
    const [stats, setStats] = useState({ customers: 0, products: 0, ordersToday: 0, pending: 0 })
    const [weekData, setWeekData] = useState<{ day: string; orders: number }[]>([])
    const [statusData, setStatusData] = useState<{ name: string; value: number; color: string }[]>([])
    const [topProducts, setTopProducts] = useState<{ name: string; qty: number }[]>([])
    const [recentOrders, setRecentOrders] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const supabase = getSupabaseClient()

    useEffect(() => {
        loadDashboard()
    }, [])

    const loadDashboard = async () => {
        setLoading(true)
        const today = new Date().toISOString().split('T')[0]
        const [
            { count: customerCount },
            { count: productCount },
            { count: todayCount },
            { count: pendingCount },
            { data: ordersData },
            { data: recentData },
            { data: itemsData },
        ] = await Promise.all([
            supabase.from('customers').select('id', { count: 'exact', head: true }).eq('is_active', true),
            supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
            supabase.from('orders').select('id', { count: 'exact', head: true }).eq('order_date', today),
            supabase.from('orders').select('id', { count: 'exact', head: true }).in('status', ['draft', 'awaiting_confirmation', 'confirmed']),
            supabase.from('orders').select('order_date, status').gte('order_date', subDays(new Date(), 6).toISOString().split('T')[0]),
            supabase.from('orders').select('*, customers(customer_name)').order('created_at', { ascending: false }).limit(10),
            supabase.from('order_items').select('quantity, products(product_description)'),
        ])

        setStats({
            customers: customerCount ?? 0,
            products: productCount ?? 0,
            ordersToday: todayCount ?? 0,
            pending: pendingCount ?? 0,
        })

        // Week bar chart
        const weekMap: Record<string, number> = {}
        for (let i = 6; i >= 0; i--) {
            const d = subDays(new Date(), i)
            weekMap[format(d, 'EEE')] = 0
        }
        ordersData?.forEach((o: any) => {
            const day = format(new Date(o.order_date), 'EEE')
            if (weekMap[day] !== undefined) weekMap[day]++
        })
        setWeekData(Object.entries(weekMap).map(([day, orders]) => ({ day, orders })))

        // Status pie chart
        const statusMap: Record<string, number> = {}
        recentData?.forEach((o: any) => {
            statusMap[o.status] = (statusMap[o.status] ?? 0) + 1
        })
        setStatusData(Object.entries(statusMap).map(([name, value]) => ({
            name: name.replace('_', ' '),
            value,
            color: STATUS_COLORS[name] ?? '#6B7280',
        })))

        // Top products
        const productMap: Record<string, number> = {}
        itemsData?.forEach((item: any) => {
            const name = item.products?.product_description ?? 'Unknown'
            productMap[name] = (productMap[name] ?? 0) + (item.quantity ?? 0)
        })
        const sorted = Object.entries(productMap).sort((a, b) => b[1] - a[1]).slice(0, 5)
        setTopProducts(sorted.map(([name, qty]) => ({ name: name.length > 28 ? name.slice(0, 28) + '…' : name, qty })))

        setRecentOrders(recentData ?? [])
        setLoading(false)
    }

    const chartTooltipStyle = {
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        color: 'var(--text-primary)',
        fontSize: '12px',
    }

    return (
        <Layout>
            <div className="space-y-6">
                <div>
                    <h1 className="page-title text-2xl">Welcome</h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Here is your dashboard overview for today.</p>
                </div>
                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children animate-fade-in">
                    <StatsCard title="Active Customers" value={stats.customers} icon={Users} color="var(--forest)" loading={loading} delay={0} />
                    <StatsCard title="Active Products" value={stats.products} icon={Package} color="var(--gold)" loading={loading} delay={80} />
                    <StatsCard title="Orders Today" value={stats.ordersToday} icon={ShoppingCart} color="#3B82F6" loading={loading} delay={160} />
                    <StatsCard title="Pending Orders" value={stats.pending} icon={Clock} color="#E67E22" loading={loading} delay={240} />
                </div>

                {/* Charts row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Orders this week */}
                    <div className="card p-5 lg:col-span-2">
                        <h3 className="section-title mb-4">Orders This Week</h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={weekData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip contentStyle={chartTooltipStyle} />
                                <Bar dataKey="orders" fill="var(--forest)" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Orders by status */}
                    <div className="card p-5">
                        <h3 className="section-title mb-4">By Status</h3>
                        {statusData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={200}>
                                <PieChart>
                                    <Pie data={statusData} dataKey="value" cx="50%" cy="50%" outerRadius={70} paddingAngle={3}>
                                        {statusData.map((entry, i) => (
                                            <Cell key={i} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={chartTooltipStyle} />
                                    <Legend
                                        formatter={(value) => <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{value}</span>}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-48 flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>
                                <span className="text-sm">No order data yet</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Top products */}
                {topProducts.length > 0 && (
                    <div className="card p-5">
                        <div className="flex items-center gap-2 mb-4">
                            <TrendingUp size={18} style={{ color: 'var(--gold)' }} />
                            <h3 className="section-title">Top 5 Products Ordered</h3>
                        </div>
                        <ResponsiveContainer width="100%" height={180}>
                            <BarChart data={topProducts} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={160} />
                                <Tooltip contentStyle={chartTooltipStyle} />
                                <Bar dataKey="qty" fill="var(--gold)" radius={[0, 6, 6, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* Recent orders */}
                <div className="card overflow-hidden">
                    <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
                        <h3 className="section-title">Recent Orders</h3>
                        <button onClick={() => router.push('/orders')} className="text-xs font-medium" style={{ color: 'var(--forest)' }}>
                            View all →
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ backgroundColor: 'var(--bg-primary)' }}>
                                    {['Order #', 'Customer', 'Date', 'Status'].map(h => (
                                        <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 4 }).map((_, i) => (
                                        <tr key={i} className="table-row">
                                            {Array.from({ length: 4 }).map((_, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 rounded animate-pulse" style={{ backgroundColor: 'var(--border)', width: j === 0 ? '80px' : '100px' }} />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : recentOrders.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                                            No orders yet
                                        </td>
                                    </tr>
                                ) : (
                                    recentOrders.map((order: any) => (
                                        <tr
                                            key={order.id}
                                            className="table-row cursor-pointer"
                                            onClick={() => router.push(`/orders/${order.id}`)}
                                        >
                                            <td className="px-4 py-3 font-medium text-xs" style={{ color: 'var(--text-primary)' }}>{order.order_number}</td>
                                            <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{order.customers?.customer_name}</td>
                                            <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{order.order_date ? format(new Date(order.order_date), 'dd MMM yyyy') : '—'}</td>
                                            <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </Layout>
    )
}

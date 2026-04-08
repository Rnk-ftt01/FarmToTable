'use client'

import { format } from 'date-fns'

interface OrderItem {
    id: string
    quantity: number
    products: {
        product_description: string
        uom: string
        category: string
        categories: { category_name: string } | null
    } | null
}

interface Order {
    order_number: string
    delivery_date: string | null
    order_date: string | null
    customer_lpo_number: string | null
    delivery_type: string | null
    special_remarks: string | null
    customers: {
        customer_name: string
    } | null
    customer_branches: {
        branch_name: string
    } | null
    order_items: OrderItem[]
}

export default function OrderPrintTemplate({ order }: { order: Order }) {
    if (!order) return null

    return (
        <div id="print-order-content" className="bg-white p-10 font-sans text-black max-w-[800px] mx-auto hidden print:block border border-slate-100 shadow-sm leading-normal">
            {/* Header Box */}
            <div className="border border-[#1A2744] p-0.5 mb-8">
                <div className="bg-[#1A2744] text-white flex items-center p-5 min-h-[140px]">
                    <div className="w-28 h-28 bg-white p-2 border border-slate-300 rounded-sm flex items-center justify-center shrink-0">
                        <img src="/logo.png" alt="Logo" className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="flex-1 text-center px-4 flex flex-col justify-center items-center min-h-[140px]">
                        <h1 className="text-3xl font-bold tracking-tight uppercase leading-tight">Farm to Table Food Processing</h1>
                        <h2 className="text-4xl font-bold mt-2 font-arabic leading-tight" dir="rtl">فارم تو تيبل للأغذية</h2>
                    </div>
                </div>
            </div>

            {/* Basic Info (Order # & Due Date) */}
            <div className="grid grid-cols-2 border border-slate-300 mb-6 overflow-hidden text-base">
                <div className="flex border-r border-slate-300">
                    <div className="bg-[#E9EEF2] px-4 py-3 font-semibold text-slate-800 w-[45%] flex items-center border-r border-slate-300">
                        Production Order #:
                    </div>
                    <div className="px-5 py-3 flex items-center font-medium">
                        {order.order_number}
                    </div>
                </div>
                <div className="flex">
                    <div className="bg-[#E9EEF2] px-4 py-3 font-semibold text-slate-800 w-[45%] flex items-center border-r border-slate-300">
                        Due Date:
                    </div>
                    <div className="px-5 py-3 flex items-center font-medium">
                        {order.delivery_date || '—'}
                    </div>
                </div>
            </div>

            {/* Customer Box */}
            <div className="bg-[#1A2744] text-white text-center py-5 mb-6 shadow-sm border border-[#1A2744]">
                <h3 className="text-2xl font-bold uppercase tracking-wider">Customer: {order.customers?.customer_name}</h3>
            </div>

            {/* Detailed Info Table */}
            <div className="grid grid-cols-2 border border-slate-300 mb-8 overflow-hidden text-sm">
                {/* Left Side */}
                <div className="border-r border-slate-300">
                    <div className="flex border-b border-slate-300 min-h-[52px]">
                        <div className="bg-[#E9EEF2] px-4 py-2 font-semibold text-slate-800 w-1/2 flex items-center border-r border-slate-300 leading-tight">
                            Customer ORDER/LPO NO:
                        </div>
                        <div className="px-5 py-2 flex items-center">
                            {order.customer_lpo_number || '—'}
                        </div>
                    </div>
                    <div className="flex border-b border-slate-300 min-h-[52px]">
                        <div className="bg-[#E9EEF2] px-4 py-2 font-semibold text-slate-800 w-1/2 flex items-center border-r border-slate-300">
                            Order Date:
                        </div>
                        <div className="px-5 py-2 flex items-center">
                            {order.order_date ? format(new Date(order.order_date), 'dd/MM/yyyy') : '—'}
                        </div>
                    </div>
                    <div className="flex min-h-[52px]">
                        <div className="bg-[#E9EEF2] px-4 py-2 font-semibold text-slate-800 w-1/2 flex items-center border-r border-slate-300 leading-tight">
                            FTT Received Date:
                        </div>
                        <div className="px-5 py-2 flex items-center">
                            {order.order_date ? format(new Date(order.order_date), 'dd/MM/yyyy') : '—'}
                        </div>
                    </div>
                </div>
                {/* Right Side */}
                <div>
                    <div className="flex border-b border-slate-300 min-h-[52px]">
                        <div className="bg-[#E9EEF2] px-4 py-2 font-semibold text-slate-800 w-[45%] flex items-center border-r border-slate-300">
                            Delivery Type:
                        </div>
                        <div className="px-5 py-2 flex items-center capitalize">
                            {order.delivery_type?.replace('_', ' ') || '—'}
                        </div>
                    </div>
                    <div className="flex border-b border-slate-300 min-h-[52px]">
                        <div className="bg-[#E9EEF2] px-4 py-2 font-semibold text-slate-800 w-[45%] flex items-center border-r border-slate-300">
                            Delivery Address:
                        </div>
                        <div className="px-5 py-2 flex items-center text-black font-medium text-base">
                            {order.customer_branches?.branch_name || '—'}
                        </div>
                    </div>
                    <div className="flex min-h-[52px]">
                        <div className="bg-[#E9EEF2] px-4 py-2 font-semibold text-slate-800 w-[45%] flex items-center border-r border-slate-300">
                        </div>
                        <div className="px-5 py-2 flex items-center">
                        </div>
                    </div>
                </div>
            </div>

            {/* Items Table - Removed redundancy and filler rows */}
            <table className="w-full border-collapse border border-slate-400 mb-8 text-sm">
                <thead>
                    <tr className="bg-[#1A2744] text-white">
                        <th className="border border-slate-400 p-3 text-center w-12 font-bold uppercase tracking-wider text-[11px]">#</th>
                        <th className="border border-slate-400 p-3 text-left px-5 font-bold uppercase tracking-wider text-[11px]">Product Description</th>
                        <th className="border border-slate-400 p-3 text-center w-24 font-bold uppercase tracking-wider text-[11px]">UOM</th>
                        <th className="border border-slate-400 p-3 text-center w-28 font-bold uppercase tracking-wider text-[11px]">Category</th>
                        <th className="border border-slate-400 p-3 text-center w-24 font-bold uppercase tracking-wider text-[11px]">QTY.</th>
                        <th className="border border-slate-400 p-3 text-left px-5 font-bold uppercase tracking-wider text-[11px]">Remarks</th>
                    </tr>
                </thead>
                <tbody>
                    {order.order_items.map((item, index) => (
                        <tr key={item.id} className="min-h-[50px] odd:bg-white even:bg-slate-50/30">
                            <td className="border border-slate-300 p-3 text-center text-black font-medium">{index + 1}</td>
                            <td className="border border-slate-300 p-4 font-bold text-base px-5 leading-relaxed text-black">{item.products?.product_description}</td>
                            <td className="border border-slate-300 p-3 text-center font-bold text-base text-black">{item.products?.uom}</td>
                            <td className="border border-slate-300 p-3 text-center text-black text-base font-bold">{item.products?.categories?.category_name || item.products?.category || '—'}</td>
                            <td className="border border-slate-300 p-3 text-center font-bold text-base text-black">{item.quantity}</td>
                            <td className="border border-slate-300 p-3 px-5 italic text-black text-[11px]"></td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Footer Summary & Signatures Area */}
            <div className="grid grid-cols-1 border border-slate-400 rounded-sm text-sm overflow-hidden mb-12">
                <div className="flex border-b border-slate-300 min-h-[54px]">
                    <div className="bg-[#E9EEF2] px-5 py-3 font-semibold text-slate-800 w-1/4 flex items-center border-r border-slate-300">
                        Other Remarks:
                    </div>
                    <div className="px-6 py-3 flex items-center font-bold text-black">
                        {order.special_remarks || '—'}
                    </div>
                </div>
                <div className="flex border-b border-slate-300 min-h-[54px]">
                    <div className="bg-[#E9EEF2] px-5 py-3 font-semibold text-slate-800 w-1/4 flex items-center border-r border-slate-300">
                        Order by:
                    </div>
                    <div className="px-6 py-3 flex items-center font-semibold text-slate-900">
                        {order.customers?.customer_name}
                    </div>
                </div>
                <div className="flex min-h-[54px]">
                    <div className="bg-[#E9EEF2] px-5 py-3 font-semibold text-slate-800 w-1/4 flex items-center border-r border-slate-300">
                        Sent by:
                    </div>
                    <div className="px-6 py-3 flex items-center font-bold text-black">
                        Farmy
                    </div>
                </div>
            </div>

            {/* Footer Page Branding */}
            <div className="mt-16 pt-6 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium uppercase tracking-[0.2em]">
                <div>FTT Production System</div>
                <div className="text-right">Generated: {format(new Date(), 'dd/MM/yyyy HH:mm')}</div>
            </div>
        </div>
    )
}

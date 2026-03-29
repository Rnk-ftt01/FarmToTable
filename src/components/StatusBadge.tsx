const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    draft: { label: 'Draft', color: '#6B7280', bg: '#F3F4F6' },
    awaiting_confirmation: { label: 'Awaiting', color: '#3B82F6', bg: '#EFF6FF' },
    confirmed: { label: 'Confirmed', color: '#10B981', bg: '#ECFDF5' },
    production_sent: { label: 'Production', color: '#8B5CF6', bg: '#F5F3FF' },
    completed: { label: 'Completed', color: '#065F46', bg: '#D1FAE5' },
    cancelled: { label: 'Cancelled', color: '#EF4444', bg: '#FEF2F2' },
}

export default function StatusBadge({ status }: { status: string }) {
    const cfg = statusConfig[status] ?? { label: status, color: '#6B7280', bg: '#F3F4F6' }
    return (
        <span
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            style={{ color: cfg.color, backgroundColor: cfg.bg }}
        >
            <span
                className="w-1.5 h-1.5 rounded-full mr-1.5 shrink-0"
                style={{ backgroundColor: cfg.color }}
            />
            {cfg.label}
        </span>
    )
}

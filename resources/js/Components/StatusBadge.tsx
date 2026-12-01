interface StatusBadgeProps {
    status: string;
    label?: string;
}

const DOT_COLOR: Record<string, string> = {
    LUNAS: 'bg-emerald-600',
    TERSEDIA: 'bg-emerald-600',
    AKTIF: 'bg-emerald-600',
    SELESAI: 'bg-emerald-600',
    DIKEMBALIKAN_PENUH: 'bg-emerald-600',
    DIKONFIRMASI: 'bg-emerald-600',
    DISETUJUI: 'bg-emerald-600',
    SEBAGIAN: 'bg-amber-600',
    DIPROSES: 'bg-amber-600',
    MENUNGGU_KONFIRMASI: 'bg-amber-600',
    SEDANG: 'bg-amber-600',
    DITAHAN: 'bg-amber-600',
    DIPOTONG_SEBAGIAN: 'bg-amber-600',
    TERISI: 'bg-[#8e8ea0]',
    BELUM: 'bg-rose-600',
    PERBAIKAN: 'bg-rose-600',
    TINGGI: 'bg-rose-600',
    DITOLAK: 'bg-rose-600',
    DIBATALKAN: 'bg-rose-600',
    HANGUS: 'bg-rose-600',
    NONAKTIF: 'bg-zinc-400',
    DIAJUKAN: 'bg-zinc-500',
    RENDAH: 'bg-zinc-400',
};

export default function StatusBadge({ status, label }: StatusBadgeProps) {
    const dot = DOT_COLOR[status] ?? 'bg-zinc-400';

    return (
        <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-2 py-1 font-mono-num text-xs font-medium text-[#000000]">
            <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
            <span>{label ?? status}</span>
        </span>
    );
}

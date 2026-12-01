import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface KeluhanAdminRow {
    keluhan_id: number;
    kode_tiket: string;
    kategori_keluhan: string;
    judul_keluhan: string;
    deskripsi_keluhan: string;
    prioritas: string;
    status_keluhan: 'DIAJUKAN' | 'DIPROSES' | 'SELESAI' | 'DITOLAK';
    catatan_penanganan: string | null;
    dibuat_pada: string;
    kontrak?: {
        unit?: { kode_unit: string };
        penyewa?: { nama_lengkap: string; no_hp: string };
    };
}

interface Props {
    keluhan: Paginated<KeluhanAdminRow>;
    filters: { status_keluhan: string };
}

export default function KeluhanAdminIndex({ keluhan, filters }: Props) {
    const [statusFilter, setStatusFilter] = useState(filters.status_keluhan ?? '');
    const [selected, setSelected] = useState<KeluhanAdminRow | null>(null);

    const form = useForm({
        status_keluhan: 'DIPROSES' as 'DIAJUKAN' | 'DIPROSES' | 'SELESAI' | 'DITOLAK',
        catatan_penanganan: '',
    });

    function openTindakLanjut(row: KeluhanAdminRow) {
        setSelected(row);
        form.setData({
            status_keluhan: row.status_keluhan,
            catatan_penanganan: row.catatan_penanganan ?? '',
        });
    }

    function submitUpdate(e: FormEvent) {
        e.preventDefault();
        if (!selected) return;
        form.patch(`/admin/keluhan/${selected.keluhan_id}`, {
            onSuccess: () => setSelected(null),
        });
    }

    function applyFilter(next: string) {
        setStatusFilter(next);
        router.get('/admin/keluhan', { status_keluhan: next }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Keluhan penghuni"
            subtitle="Tindak lanjut tiket perbaikan dan perawatan fasilitas kamar."
        >
            <Head title="Keluhan penghuni" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap gap-2">
                    {['', 'DIAJUKAN', 'DIPROSES', 'SELESAI', 'DITOLAK'].map((s) => (
                        <button
                            key={s || 'ALL'}
                            type="button"
                            onClick={() => applyFilter(s)}
                            className={`min-h-[44px] rounded-[5px] border px-3 text-sm font-medium ${
                                statusFilter === s
                                    ? 'border-[#8e8ea0] bg-[#8e8ea0] text-[#ffffff]'
                                    : 'border-[#e4e4e7] bg-[#ffffff] text-[#000000] hover:bg-[#f4f4f6]'
                            }`}
                        >
                            {s || 'Semua'}
                        </button>
                    ))}
                </div>

                <div className="space-y-3">
                    {keluhan.data.map((row) => (
                        <div key={row.keluhan_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">
                                        {row.kode_tiket} · Kamar {row.kontrak?.unit?.kode_unit ?? '-'} ·{' '}
                                        {formatTanggal(row.dibuat_pada)}
                                    </p>
                                    <p className="mt-1 font-medium text-[#000000]">{row.judul_keluhan}</p>
                                    <p className="text-xs text-[#52525b]">
                                        Pelapor: {row.kontrak?.penyewa?.nama_lengkap ?? '-'}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge status={row.prioritas} />
                                    <StatusBadge status={row.status_keluhan} />
                                    <button
                                        type="button"
                                        onClick={() => openTindakLanjut(row)}
                                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-3 text-xs font-medium hover:bg-[#f4f4f6]"
                                    >
                                        Tindak lanjut
                                    </button>
                                </div>
                            </div>
                            <p className="mt-2 text-sm text-[#52525b]">{row.deskripsi_keluhan}</p>
                            {row.catatan_penanganan ? (
                                <p className="mt-2 rounded-[5px] bg-[#fafafa] p-2 text-xs text-[#000000]">
                                    Catatan: {row.catatan_penanganan}
                                </p>
                            ) : null}
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={keluhan.links} total={keluhan.total} />
                </div>
            </div>

            {selected ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="w-full max-w-md rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold">Perbarui tiket {selected.kode_tiket}</h2>
                            <button
                                type="button"
                                onClick={() => setSelected(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <form onSubmit={submitUpdate} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Status</label>
                                <select
                                    value={form.data.status_keluhan}
                                    onChange={(e) =>
                                        form.setData(
                                            'status_keluhan',
                                            e.target.value as 'DIAJUKAN' | 'DIPROSES' | 'SELESAI' | 'DITOLAK'
                                        )
                                    }
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                >
                                    <option value="DIAJUKAN">DIAJUKAN</option>
                                    <option value="DIPROSES">DIPROSES</option>
                                    <option value="SELESAI">SELESAI</option>
                                    <option value="DITOLAK">DITOLAK</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Catatan penanganan</label>
                                <textarea
                                    rows={3}
                                    value={form.data.catatan_penanganan}
                                    onChange={(e) => form.setData('catatan_penanganan', e.target.value)}
                                    className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSelected(null)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {form.processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AppLayout>
    );
}

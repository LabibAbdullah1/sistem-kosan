import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Search, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface KontrakRow {
    kontrak_id: number;
    nomor_kontrak: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    harga_sewa_disepakati: number;
    status_kontrak: 'AKTIF' | 'SELESAI' | 'DIBATALKAN';
    unit?: { kode_unit: string; nama_unit: string };
    penyewa?: { nama_lengkap: string; no_hp: string };
    deposit?: { jumlah_deposit: number; status_deposit: string } | null;
}

interface Props {
    kontrak: Paginated<KontrakRow>;
    kamarOptions: Array<{
        unit_id: number;
        kode_unit: string;
        nama_unit: string;
        tipe_unit: string;
        harga_sewa_bulanan: number;
        status_unit: string;
    }>;
    penyewaOptions: Array<{ penyewa_id: number; nama_lengkap: string; nik: string }>;
    fasilitasOptions: Array<{ fasilitas_id: number; nama_fasilitas: string; biaya_bulanan_default: number }>;
    filters: { status_kontrak: string; search: string };
}

export default function KontrakIndex({ kontrak, kamarOptions, penyewaOptions, fasilitasOptions, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status_kontrak ?? '');
    const [modalOpen, setModalOpen] = useState(false);

    const form = useForm({
        nomor_kontrak: `KTR-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
        unit_id: kamarOptions.find((u) => u.tipe_unit === 'KAMAR' && u.status_unit === 'TERSEDIA')?.unit_id?.toString() ?? '',
        penyewa_id: penyewaOptions[0]?.penyewa_id?.toString() ?? '',
        tanggal_mulai: new Date().toISOString().slice(0, 10),
        tanggal_selesai: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
        harga_sewa_disepakati: '1500000',
        jumlah_deposit: '1000000',
        fasilitas_ids: [] as number[],
    });

    const dbError = (form.errors as Record<string, string>).database;

    function handleUnitChange(unitId: string) {
        const selected = kamarOptions.find((u) => String(u.unit_id) === unitId);
        form.setData((prev) => ({
            ...prev,
            unit_id: unitId,
            harga_sewa_disepakati: selected && selected.harga_sewa_bulanan > 0 ? String(selected.harga_sewa_bulanan) : prev.harga_sewa_disepakati,
        }));
    }

    function toggleFasilitas(id: number) {
        const exists = form.data.fasilitas_ids.includes(id);
        form.setData(
            'fasilitas_ids',
            exists ? form.data.fasilitas_ids.filter((item) => item !== id) : [...form.data.fasilitas_ids, id]
        );
    }

    function submitCreate(e: FormEvent) {
        e.preventDefault();
        form.post('/admin/kontrak', {
            onSuccess: () => setModalOpen(false),
        });
    }

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/kontrak', { search, status_kontrak: status }, { preserveState: true, replace: true });
    }

    function handleUpdateStatus(id: number, nextStatus: 'SELESAI' | 'DIBATALKAN') {
        if (!window.confirm(`Ubah status kontrak menjadi ${nextStatus}?`)) return;
        router.patch(`/admin/kontrak/${id}/status`, { status_kontrak: nextStatus });
    }

    return (
        <AppLayout
            title="Kontrak sewa"
            subtitle="Pembuatan kontrak melalui Stored Procedure sp_buat_kontrak_sewa dengan penguncian baris kamar."
            actions={
                <button
                    type="button"
                    onClick={() => {
                        form.clearErrors();
                        setModalOpen(true);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>Buat kontrak</span>
                </button>
            }
        >
            <Head title="Kontrak sewa" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div className="relative sm:col-span-2">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nomor kontrak, kode kamar, atau nama penyewa"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] pr-3 pl-9 text-sm"
                        />
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                        >
                            <option value="">Semua status</option>
                            <option value="AKTIF">AKTIF</option>
                            <option value="SELESAI">SELESAI</option>
                            <option value="DIBATALKAN">DIBATALKAN</option>
                        </select>
                        <button
                            type="submit"
                            className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                        >
                            Filter
                        </button>
                    </div>
                </form>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Nomor kontrak</th>
                                <th className="px-3 py-3">Kamar</th>
                                <th className="px-3 py-3">Penyewa</th>
                                <th className="px-3 py-3">Periode</th>
                                <th className="px-3 py-3 text-right">Harga sewa</th>
                                <th className="px-3 py-3 text-right">Deposit</th>
                                <th className="px-3 py-3">Status</th>
                                <th className="px-3 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {kontrak.data.map((row) => (
                                <tr key={row.kontrak_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-mono-num font-medium">{row.nomor_kontrak}</td>
                                    <td className="px-3 py-3">
                                        <p className="font-mono-num font-medium">{row.unit?.kode_unit}</p>
                                        <p className="text-xs text-[#52525b]">{row.unit?.nama_unit}</p>
                                    </td>
                                    <td className="px-3 py-3">
                                        <p className="font-medium">{row.penyewa?.nama_lengkap}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.penyewa?.no_hp}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {formatTanggal(row.tanggal_mulai)} - {formatTanggal(row.tanggal_selesai)}
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                                        {formatRupiah(row.harga_sewa_disepakati)}
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num text-xs text-[#52525b]">
                                        {row.deposit ? formatRupiah(row.deposit.jumlah_deposit) : '-'}
                                    </td>
                                    <td className="px-3 py-3">
                                        <StatusBadge status={row.status_kontrak} />
                                    </td>
                                    <td className="px-3 py-3 text-right">
                                        {row.status_kontrak === 'AKTIF' ? (
                                            <div className="inline-flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateStatus(row.kontrak_id, 'SELESAI')}
                                                    className="min-h-[36px] rounded-[5px] border border-[#e4e4e7] px-2 text-xs font-medium hover:bg-[#f4f4f6]"
                                                >
                                                    Selesaikan
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateStatus(row.kontrak_id, 'DIBATALKAN')}
                                                    className="min-h-[36px] rounded-[5px] border border-[#e4e4e7] px-2 text-xs font-medium text-rose-700 hover:bg-[#f4f4f6]"
                                                >
                                                    Batalkan
                                                </button>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-[#8e8ea0]">-</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {kontrak.data.map((row) => (
                        <div key={row.kontrak_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.nomor_kontrak}</p>
                                    <p className="font-medium">{row.penyewa?.nama_lengkap}</p>
                                </div>
                                <StatusBadge status={row.status_kontrak} />
                            </div>
                            <div className="mt-2 space-y-1 text-xs text-[#52525b]">
                                <p>Kamar: <span className="font-mono-num text-[#000000]">{row.unit?.kode_unit}</span></p>
                                <p>Sewa: <span className="font-mono-num font-medium text-[#000000]">{formatRupiah(row.harga_sewa_disepakati)}</span></p>
                                <p className="font-mono-num">{formatTanggal(row.tanggal_mulai)} - {formatTanggal(row.tanggal_selesai)}</p>
                            </div>
                            {row.status_kontrak === 'AKTIF' ? (
                                <div className="mt-3 flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateStatus(row.kontrak_id, 'SELESAI')}
                                        className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium"
                                    >
                                        Selesaikan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateStatus(row.kontrak_id, 'DIBATALKAN')}
                                        className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium text-rose-700"
                                    >
                                        Batalkan
                                    </button>
                                </div>
                            ) : null}
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={kontrak.links} total={kontrak.total} />
                </div>
            </div>

            {modalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold">Buat kontrak sewa baru</h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        {dbError ? (
                            <div className="mb-4 rounded-[5px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
                                {dbError}
                            </div>
                        ) : null}

                        <form onSubmit={submitCreate} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Nomor kontrak</label>
                                <input
                                    type="text"
                                    value={form.data.nomor_kontrak}
                                    onChange={(e) => form.setData('nomor_kontrak', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Unit properti</label>
                                <select
                                    value={form.data.unit_id}
                                    onChange={(e) => handleUnitChange(e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                >
                                    {kamarOptions.map((u) => (
                                        <option key={u.unit_id} value={u.unit_id}>
                                            {u.kode_unit} - {u.nama_unit} [{u.tipe_unit} / {u.status_unit}]
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Penyewa</label>
                                <select
                                    value={form.data.penyewa_id}
                                    onChange={(e) => form.setData('penyewa_id', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                >
                                    {penyewaOptions.map((p) => (
                                        <option key={p.penyewa_id} value={p.penyewa_id}>
                                            {p.nama_lengkap} ({p.nik})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tanggal mulai</label>
                                    <input
                                        type="date"
                                        value={form.data.tanggal_mulai}
                                        onChange={(e) => form.setData('tanggal_mulai', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tanggal selesai</label>
                                    <input
                                        type="date"
                                        value={form.data.tanggal_selesai}
                                        onChange={(e) => form.setData('tanggal_selesai', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.tanggal_selesai ? <p className="mt-1 text-xs text-rose-700">{form.errors.tanggal_selesai}</p> : null}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Harga sewa disepakati</label>
                                    <input
                                        type="number"
                                        value={form.data.harga_sewa_disepakati}
                                        onChange={(e) => form.setData('harga_sewa_disepakati', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Deposit awal</label>
                                    <input
                                        type="number"
                                        value={form.data.jumlah_deposit}
                                        onChange={(e) => form.setData('jumlah_deposit', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="mb-2 text-sm font-medium">Fasilitas tambahan kontrak</p>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {fasilitasOptions.map((f) => (
                                        <label
                                            key={f.fasilitas_id}
                                            className="flex min-h-[44px] items-center justify-between gap-2 rounded-[5px] border border-[#e4e4e7] px-3 text-xs"
                                        >
                                            <span className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    checked={form.data.fasilitas_ids.includes(f.fasilitas_id)}
                                                    onChange={() => toggleFasilitas(f.fasilitas_id)}
                                                    className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                                                />
                                                <span>{f.nama_fasilitas}</span>
                                            </span>
                                            <span className="font-mono-num text-[#52525b]">
                                                {formatRupiah(f.biaya_bulanan_default)}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {form.processing ? 'Memproses...' : 'Buat kontrak'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AppLayout>
    );
}

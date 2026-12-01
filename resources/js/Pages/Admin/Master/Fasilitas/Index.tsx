import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah } from '@/lib/format';
import type { Paginated } from '@/types';

interface FasilitasRow {
    fasilitas_id: number;
    kode_fasilitas: string;
    nama_fasilitas: string;
    biaya_bulanan_default: number;
    satuan: string;
    status_tersedia: boolean;
}

interface Props {
    fasilitas: Paginated<FasilitasRow>;
    filters: { search: string };
}

export default function FasilitasIndex({ fasilitas, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<FasilitasRow | null>(null);

    const form = useForm({
        kode_fasilitas: '',
        nama_fasilitas: '',
        biaya_bulanan_default: '100000',
        satuan: 'bulan',
        status_tersedia: true,
    });

    function openCreate() {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    }

    function openEdit(row: FasilitasRow) {
        setEditing(row);
        form.setData({
            kode_fasilitas: row.kode_fasilitas,
            nama_fasilitas: row.nama_fasilitas,
            biaya_bulanan_default: String(row.biaya_bulanan_default),
            satuan: row.satuan,
            status_tersedia: row.status_tersedia,
        });
        form.clearErrors();
        setModalOpen(true);
    }

    function submitForm(e: FormEvent) {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/fasilitas/${editing.fasilitas_id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/fasilitas', {
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/fasilitas', { search }, { preserveState: true, replace: true });
    }

    function handleDelete(row: FasilitasRow) {
        if (!window.confirm(`Hapus fasilitas ${row.nama_fasilitas}?`)) return;
        router.delete(`/admin/fasilitas/${row.fasilitas_id}`);
    }

    return (
        <AppLayout
            title="Master fasilitas"
            subtitle="Katalog layanan tambahan bulanan seperti WiFi, laundry, parkir, dan pembersihan."
            actions={
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>Tambah fasilitas</span>
                </button>
            }
        >
            <Head title="Master fasilitas" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={handleSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari kode atau nama fasilitas"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] pr-3 pl-9 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                    >
                        Cari
                    </button>
                </form>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Kode</th>
                                <th className="px-3 py-3">Nama fasilitas</th>
                                <th className="px-3 py-3 text-right">Biaya default</th>
                                <th className="px-3 py-3">Satuan</th>
                                <th className="px-3 py-3">Status</th>
                                <th className="px-3 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {fasilitas.data.map((row) => (
                                <tr key={row.fasilitas_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-mono-num font-medium">{row.kode_fasilitas}</td>
                                    <td className="px-3 py-3 font-medium text-[#000000]">{row.nama_fasilitas}</td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                                        {formatRupiah(row.biaya_bulanan_default)}
                                    </td>
                                    <td className="px-3 py-3 text-[#52525b]">{row.satuan}</td>
                                    <td className="px-3 py-3">
                                        <StatusBadge
                                            status={row.status_tersedia ? 'TERSEDIA' : 'NONAKTIF'}
                                            label={row.status_tersedia ? 'Tersedia' : 'Nonaktif'}
                                        />
                                    </td>
                                    <td className="px-3 py-3 text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(row)}
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#000000]"
                                            >
                                                <Pencil className="h-4 w-4" strokeWidth={1.5} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(row)}
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-rose-700"
                                            >
                                                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {fasilitas.data.map((row) => (
                        <div key={row.fasilitas_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_fasilitas}</p>
                                    <p className="font-medium text-[#000000]">{row.nama_fasilitas}</p>
                                </div>
                                <StatusBadge
                                    status={row.status_tersedia ? 'TERSEDIA' : 'NONAKTIF'}
                                    label={row.status_tersedia ? 'Tersedia' : 'Nonaktif'}
                                />
                            </div>
                            <p className="mt-2 font-mono-num text-sm font-medium text-[#000000]">
                                {formatRupiah(row.biaya_bulanan_default)} / {row.satuan}
                            </p>
                            <div className="mt-4 flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => openEdit(row)}
                                    className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium"
                                >
                                    Ubah
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(row)}
                                    className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium text-rose-700"
                                >
                                    Hapus
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={fasilitas.links} total={fasilitas.total} />
                </div>
            </div>

            {modalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="w-full max-w-md rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold">
                                {editing ? 'Ubah fasilitas' : 'Tambah fasilitas'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <form onSubmit={submitForm} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Kode fasilitas</label>
                                <input
                                    type="text"
                                    value={form.data.kode_fasilitas}
                                    onChange={(e) => form.setData('kode_fasilitas', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {form.errors.kode_fasilitas ? <p className="mt-1 text-xs text-rose-700">{form.errors.kode_fasilitas}</p> : null}
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Nama fasilitas</label>
                                <input
                                    type="text"
                                    value={form.data.nama_fasilitas}
                                    onChange={(e) => form.setData('nama_fasilitas', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Biaya bulanan</label>
                                    <input
                                        type="number"
                                        value={form.data.biaya_bulanan_default}
                                        onChange={(e) => form.setData('biaya_bulanan_default', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Satuan</label>
                                    <input
                                        type="text"
                                        value={form.data.satuan}
                                        onChange={(e) => form.setData('satuan', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                    />
                                </div>
                            </div>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.data.status_tersedia}
                                    onChange={(e) => form.setData('status_tersedia', e.target.checked)}
                                    className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                                />
                                <span>Tersedia untuk dipilih pada kontrak</span>
                            </label>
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

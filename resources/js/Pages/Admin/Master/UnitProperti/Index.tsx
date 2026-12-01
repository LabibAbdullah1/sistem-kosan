import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah } from '@/lib/format';
import type { Paginated } from '@/types';

interface UnitRow {
    unit_id: number;
    pemilik_id: number;
    induk_unit_id: number | null;
    kode_unit: string;
    nama_unit: string;
    tipe_unit: 'GEDUNG' | 'LANTAI' | 'KAMAR';
    tarif_kwh: number;
    harga_sewa_bulanan: number;
    luas_m2: number | null;
    status_unit: 'TERSEDIA' | 'TERISI' | 'PERBAIKAN' | 'NONAKTIF';
    alamat_lengkap: string | null;
    pemilik?: { pemilik_id: number; nama_pemilik: string };
    parent?: { unit_id: number; kode_unit: string; nama_unit: string } | null;
    fasilitas?: Array<{ fasilitas_id: number; nama_fasilitas: string }>;
}

interface Props {
    units: Paginated<UnitRow>;
    pemilikOptions: Array<{ pemilik_id: number; nama_pemilik: string }>;
    indukOptions: Array<{ unit_id: number; kode_unit: string; nama_unit: string; tipe_unit: string; pemilik_id: number }>;
    fasilitasOptions: Array<{ fasilitas_id: number; nama_fasilitas: string }>;
    filters: { search: string; tipe_unit: string; status_unit: string };
}

export default function UnitPropertiIndex({ units, pemilikOptions, indukOptions, fasilitasOptions, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [tipeFilter, setTipeFilter] = useState(filters.tipe_unit ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status_unit ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<UnitRow | null>(null);

    const form = useForm({
        pemilik_id: pemilikOptions[0]?.pemilik_id ? String(pemilikOptions[0].pemilik_id) : '',
        induk_unit_id: '',
        kode_unit: '',
        nama_unit: '',
        tipe_unit: 'KAMAR' as 'GEDUNG' | 'LANTAI' | 'KAMAR',
        tarif_kwh: '1500',
        harga_sewa_bulanan: '1500000',
        luas_m2: '16',
        status_unit: 'TERSEDIA' as 'TERSEDIA' | 'TERISI' | 'PERBAIKAN' | 'NONAKTIF',
        alamat_lengkap: '',
        fasilitas_ids: [] as number[],
    });

    function openCreate() {
        setEditing(null);
        form.reset();
        form.setData('pemilik_id', pemilikOptions[0]?.pemilik_id ? String(pemilikOptions[0].pemilik_id) : '');
        form.clearErrors();
        setModalOpen(true);
    }

    function openEdit(row: UnitRow) {
        setEditing(row);
        form.setData({
            pemilik_id: String(row.pemilik_id),
            induk_unit_id: row.induk_unit_id ? String(row.induk_unit_id) : '',
            kode_unit: row.kode_unit,
            nama_unit: row.nama_unit,
            tipe_unit: row.tipe_unit,
            tarif_kwh: String(row.tarif_kwh),
            harga_sewa_bulanan: String(row.harga_sewa_bulanan),
            luas_m2: row.luas_m2 !== null ? String(row.luas_m2) : '',
            status_unit: row.status_unit,
            alamat_lengkap: row.alamat_lengkap ?? '',
            fasilitas_ids: row.fasilitas ? row.fasilitas.map((f) => f.fasilitas_id) : [],
        });
        form.clearErrors();
        setModalOpen(true);
    }

    function toggleFasilitas(id: number) {
        const exists = form.data.fasilitas_ids.includes(id);
        form.setData(
            'fasilitas_ids',
            exists ? form.data.fasilitas_ids.filter((item) => item !== id) : [...form.data.fasilitas_ids, id]
        );
    }

    function submitForm(e: FormEvent) {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/unit/${editing.unit_id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/unit', {
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/admin/unit',
            { search, tipe_unit: tipeFilter, status_unit: statusFilter },
            { preserveState: true, replace: true }
        );
    }

    function handleDelete(row: UnitRow) {
        if (!window.confirm(`Hapus unit ${row.kode_unit} (${row.nama_unit})?`)) return;
        router.delete(`/admin/unit/${row.unit_id}`);
    }

    const availableParents = indukOptions.filter((opt) => {
        if (form.data.tipe_unit === 'LANTAI') return opt.tipe_unit === 'GEDUNG';
        if (form.data.tipe_unit === 'KAMAR') return opt.tipe_unit === 'LANTAI';
        return false;
    });

    return (
        <AppLayout
            title="Unit properti"
            subtitle="Hierarki gedung, lantai, kamar, tarif listrik per kWh, dan fasilitas bawaan."
            actions={
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>Tambah unit</span>
                </button>
            }
        >
            <Head title="Unit properti" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <div className="relative sm:col-span-2">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari kode atau nama unit"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] pr-3 pl-9 text-sm"
                        />
                    </div>
                    <select
                        value={tipeFilter}
                        onChange={(e) => setTipeFilter(e.target.value)}
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                    >
                        <option value="">Semua tipe</option>
                        <option value="GEDUNG">Gedung</option>
                        <option value="LANTAI">Lantai</option>
                        <option value="KAMAR">Kamar</option>
                    </select>
                    <div className="flex gap-2">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                        >
                            <option value="">Semua status</option>
                            <option value="TERSEDIA">Tersedia</option>
                            <option value="TERISI">Terisi</option>
                            <option value="PERBAIKAN">Perbaikan</option>
                            <option value="NONAKTIF">Nonaktif</option>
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
                                <th className="px-3 py-3">Kode</th>
                                <th className="px-3 py-3">Unit & induk</th>
                                <th className="px-3 py-3">Tipe</th>
                                <th className="px-3 py-3">Pemilik</th>
                                <th className="px-3 py-3 text-right">Tarif/kWh</th>
                                <th className="px-3 py-3 text-right">Sewa/bulan</th>
                                <th className="px-3 py-3">Status</th>
                                <th className="px-3 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {units.data.map((row) => (
                                <tr key={row.unit_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-mono-num font-medium text-[#000000]">{row.kode_unit}</td>
                                    <td className="px-3 py-3">
                                        <p className="font-medium text-[#000000]">{row.nama_unit}</p>
                                        {row.parent ? (
                                            <p className="text-xs text-[#52525b]">Induk: {row.parent.nama_unit}</p>
                                        ) : null}
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.tipe_unit}</td>
                                    <td className="px-3 py-3 text-sm text-[#52525b]">{row.pemilik?.nama_pemilik ?? '-'}</td>
                                    <td className="px-3 py-3 text-right font-mono-num text-[#000000]">
                                        {formatRupiah(row.tarif_kwh)}
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium text-[#000000]">
                                        {row.tipe_unit === 'KAMAR' ? formatRupiah(row.harga_sewa_bulanan) : '-'}
                                    </td>
                                    <td className="px-3 py-3">
                                        <StatusBadge status={row.status_unit} />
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
                    {units.data.map((row) => (
                        <div key={row.unit_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">
                                        {row.kode_unit} · {row.tipe_unit}
                                    </p>
                                    <p className="font-medium text-[#000000]">{row.nama_unit}</p>
                                </div>
                                <StatusBadge status={row.status_unit} />
                            </div>
                            <div className="mt-3 space-y-1 text-xs text-[#52525b]">
                                <p>Pemilik: {row.pemilik?.nama_pemilik ?? '-'}</p>
                                {row.tipe_unit === 'KAMAR' ? (
                                    <p>Sewa: <span className="font-mono-num font-medium text-[#000000]">{formatRupiah(row.harga_sewa_bulanan)}</span></p>
                                ) : null}
                            </div>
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
                    <Pagination links={units.links} total={units.total} />
                </div>
            </div>

            {modalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold text-[#000000]">
                                {editing ? 'Ubah unit properti' : 'Tambah unit properti'}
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
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Pemilik</label>
                                    <select
                                        value={form.data.pemilik_id}
                                        onChange={(e) => form.setData('pemilik_id', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                    >
                                        {pemilikOptions.map((p) => (
                                            <option key={p.pemilik_id} value={p.pemilik_id}>
                                                {p.nama_pemilik}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tipe unit</label>
                                    <select
                                        value={form.data.tipe_unit}
                                        onChange={(e) => form.setData('tipe_unit', e.target.value as 'GEDUNG' | 'LANTAI' | 'KAMAR')}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                    >
                                        <option value="GEDUNG">GEDUNG</option>
                                        <option value="LANTAI">LANTAI</option>
                                        <option value="KAMAR">KAMAR</option>
                                    </select>
                                </div>
                            </div>

                            {form.data.tipe_unit !== 'GEDUNG' ? (
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Unit induk</label>
                                    <select
                                        value={form.data.induk_unit_id}
                                        onChange={(e) => form.setData('induk_unit_id', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                    >
                                        <option value="">Pilih unit induk</option>
                                        {availableParents.map((opt) => (
                                            <option key={opt.unit_id} value={opt.unit_id}>
                                                {opt.kode_unit} - {opt.nama_unit}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : null}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Kode unit</label>
                                    <input
                                        type="text"
                                        value={form.data.kode_unit}
                                        onChange={(e) => form.setData('kode_unit', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.kode_unit ? <p className="mt-1 text-xs text-rose-700">{form.errors.kode_unit}</p> : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Status unit</label>
                                    <select
                                        value={form.data.status_unit}
                                        onChange={(e) =>
                                            form.setData(
                                                'status_unit',
                                                e.target.value as 'TERSEDIA' | 'TERISI' | 'PERBAIKAN' | 'NONAKTIF'
                                            )
                                        }
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                    >
                                        <option value="TERSEDIA">TERSEDIA</option>
                                        <option value="TERISI">TERISI</option>
                                        <option value="PERBAIKAN">PERBAIKAN</option>
                                        <option value="NONAKTIF">NONAKTIF</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Nama unit</label>
                                <input
                                    type="text"
                                    value={form.data.nama_unit}
                                    onChange={(e) => form.setData('nama_unit', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tarif/kWh</label>
                                    <input
                                        type="number"
                                        value={form.data.tarif_kwh}
                                        onChange={(e) => form.setData('tarif_kwh', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Sewa bulanan</label>
                                    <input
                                        type="number"
                                        value={form.data.harga_sewa_bulanan}
                                        onChange={(e) => form.setData('harga_sewa_bulanan', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Luas (m2)</label>
                                    <input
                                        type="number"
                                        step="0.5"
                                        value={form.data.luas_m2}
                                        onChange={(e) => form.setData('luas_m2', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                            </div>

                            {form.data.tipe_unit === 'KAMAR' ? (
                                <div>
                                    <p className="mb-2 text-sm font-medium">Fasilitas bawaan kamar</p>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        {fasilitasOptions.map((fas) => (
                                            <label
                                                key={fas.fasilitas_id}
                                                className="flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={form.data.fasilitas_ids.includes(fas.fasilitas_id)}
                                                    onChange={() => toggleFasilitas(fas.fasilitas_id)}
                                                    className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                                                />
                                                <span>{fas.nama_fasilitas}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            ) : null}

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

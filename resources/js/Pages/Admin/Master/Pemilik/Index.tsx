import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import type { Paginated } from '@/types';

interface PemilikRow {
    pemilik_id: number;
    akun_id: number | null;
    kode_pemilik: string;
    nama_pemilik: string;
    nik_pemilik: string;
    no_telepon: string;
    no_rekening: string;
    nama_bank: string;
    alamat_domisili: string;
    units_count: number;
    akun?: {
        akun_id: number;
        username: string;
        email: string;
        status_aktif: boolean;
    } | null;
}

interface Props {
    pemilik: Paginated<PemilikRow>;
    filters: { search: string };
}

export default function PemilikIndex({ pemilik, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<PemilikRow | null>(null);

    const form = useForm({
        kode_pemilik: '',
        nama_pemilik: '',
        nik_pemilik: '',
        no_telepon: '',
        no_rekening: '',
        nama_bank: '',
        alamat_domisili: '',
        buat_akun: false,
        username: '',
        email: '',
        password: '',
    });

    function openCreate() {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    }

    function openEdit(row: PemilikRow) {
        setEditing(row);
        form.setData({
            kode_pemilik: row.kode_pemilik,
            nama_pemilik: row.nama_pemilik,
            nik_pemilik: row.nik_pemilik,
            no_telepon: row.no_telepon,
            no_rekening: row.no_rekening,
            nama_bank: row.nama_bank,
            alamat_domisili: row.alamat_domisili,
            buat_akun: false,
            username: '',
            email: '',
            password: '',
        });
        form.clearErrors();
        setModalOpen(true);
    }

    function submitForm(e: FormEvent) {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/pemilik/${editing.pemilik_id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/pemilik', {
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/pemilik', { search }, { preserveState: true, replace: true });
    }

    function handleDelete(row: PemilikRow) {
        if (!window.confirm(`Hapus data pemilik ${row.nama_pemilik}?`)) return;
        router.delete(`/admin/pemilik/${row.pemilik_id}`);
    }

    return (
        <AppLayout
            title="Pemilik properti"
            subtitle="Kelola data pemilik kos, rekening pencairan, dan akun portal pemilik."
            actions={
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>Tambah pemilik</span>
                </button>
            }
        >
            <Head title="Pemilik properti" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={handleSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari kode, nama, atau NIK pemilik"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] pr-3 pl-9 text-sm text-[#000000] placeholder:text-[#8e8ea0]"
                        />
                    </div>
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                    >
                        Cari
                    </button>
                </form>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Kode</th>
                                <th className="px-3 py-3">Nama pemilik</th>
                                <th className="px-3 py-3">NIK</th>
                                <th className="px-3 py-3">Rekening</th>
                                <th className="px-3 py-3">Akun portal</th>
                                <th className="px-3 py-3 text-right">Unit</th>
                                <th className="px-3 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {pemilik.data.map((row) => (
                                <tr key={row.pemilik_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-mono-num font-medium text-[#000000]">{row.kode_pemilik}</td>
                                    <td className="px-3 py-3">
                                        <p className="font-medium text-[#000000]">{row.nama_pemilik}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.no_telepon}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.nik_pemilik}</td>
                                    <td className="px-3 py-3">
                                        <p className="text-sm text-[#000000]">{row.nama_bank}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.no_rekening}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {row.akun ? row.akun.username : 'Belum ditautkan'}
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium text-[#000000]">
                                        {row.units_count}
                                    </td>
                                    <td className="px-3 py-3 text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(row)}
                                                aria-label={`Ubah ${row.nama_pemilik}`}
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#000000]"
                                            >
                                                <Pencil className="h-4 w-4" strokeWidth={1.5} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(row)}
                                                aria-label={`Hapus ${row.nama_pemilik}`}
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-rose-700"
                                            >
                                                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {pemilik.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-3 py-8 text-center text-sm text-[#8e8ea0]">
                                        Tidak ada data pemilik ditemukan.
                                    </td>
                                </tr>
                            ) : null}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {pemilik.data.map((row) => (
                        <div key={row.pemilik_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_pemilik}</p>
                                    <p className="font-medium text-[#000000]">{row.nama_pemilik}</p>
                                </div>
                                <span className="font-mono-num text-xs text-[#52525b]">{row.units_count} unit</span>
                            </div>
                            <div className="mt-3 space-y-1 text-xs text-[#52525b]">
                                <p>Bank: {row.nama_bank} (<span className="font-mono-num">{row.no_rekening}</span>)</p>
                                <p>Telepon: <span className="font-mono-num">{row.no_telepon}</span></p>
                                <p>Akun: <span className="font-mono-num">{row.akun ? row.akun.username : 'Belum ditautkan'}</span></p>
                            </div>
                            <div className="mt-4 flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => openEdit(row)}
                                    className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                                >
                                    Ubah
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(row)}
                                    className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium text-rose-700 hover:bg-[#f4f4f6]"
                                >
                                    Hapus
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={pemilik.links} total={pemilik.total} />
                </div>
            </div>

            {modalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold text-[#000000]">
                                {editing ? 'Ubah pemilik properti' : 'Tambah pemilik properti'}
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
                                    <label className="mb-1 block text-sm font-medium text-[#000000]">Kode pemilik</label>
                                    <input
                                        type="text"
                                        value={form.data.kode_pemilik}
                                        onChange={(e) => form.setData('kode_pemilik', e.target.value)}
                                        placeholder="OWN-003"
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.kode_pemilik ? <p className="mt-1 text-xs text-rose-700">{form.errors.kode_pemilik}</p> : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-[#000000]">NIK (16 digit)</label>
                                    <input
                                        type="text"
                                        maxLength={16}
                                        value={form.data.nik_pemilik}
                                        onChange={(e) => form.setData('nik_pemilik', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.nik_pemilik ? <p className="mt-1 text-xs text-rose-700">{form.errors.nik_pemilik}</p> : null}
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-[#000000]">Nama lengkap</label>
                                <input
                                    type="text"
                                    value={form.data.nama_pemilik}
                                    onChange={(e) => form.setData('nama_pemilik', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                                {form.errors.nama_pemilik ? <p className="mt-1 text-xs text-rose-700">{form.errors.nama_pemilik}</p> : null}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-[#000000]">No. telepon</label>
                                    <input
                                        type="text"
                                        value={form.data.no_telepon}
                                        onChange={(e) => form.setData('no_telepon', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.no_telepon ? <p className="mt-1 text-xs text-rose-700">{form.errors.no_telepon}</p> : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-[#000000]">Nama bank</label>
                                    <input
                                        type="text"
                                        value={form.data.nama_bank}
                                        onChange={(e) => form.setData('nama_bank', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                    />
                                    {form.errors.nama_bank ? <p className="mt-1 text-xs text-rose-700">{form.errors.nama_bank}</p> : null}
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-[#000000]">Nomor rekening</label>
                                <input
                                    type="text"
                                    value={form.data.no_rekening}
                                    onChange={(e) => form.setData('no_rekening', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {form.errors.no_rekening ? <p className="mt-1 text-xs text-rose-700">{form.errors.no_rekening}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-[#000000]">Alamat domisili</label>
                                <textarea
                                    rows={2}
                                    value={form.data.alamat_domisili}
                                    onChange={(e) => form.setData('alamat_domisili', e.target.value)}
                                    className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                />
                                {form.errors.alamat_domisili ? <p className="mt-1 text-xs text-rose-700">{form.errors.alamat_domisili}</p> : null}
                            </div>

                            {!editing ? (
                                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-4">
                                    <label className="flex items-center gap-2 text-sm font-medium text-[#000000]">
                                        <input
                                            type="checkbox"
                                            checked={form.data.buat_akun}
                                            onChange={(e) => form.setData('buat_akun', e.target.checked)}
                                            className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                                        />
                                        <span>Buat akun login portal pemilik</span>
                                    </label>

                                    {form.data.buat_akun ? (
                                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-[#52525b]">Username</label>
                                                <input
                                                    type="text"
                                                    value={form.data.username}
                                                    onChange={(e) => form.setData('username', e.target.value)}
                                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                                />
                                                {form.errors.username ? <p className="mt-1 text-xs text-rose-700">{form.errors.username}</p> : null}
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-[#52525b]">Email</label>
                                                <input
                                                    type="email"
                                                    value={form.data.email}
                                                    onChange={(e) => form.setData('email', e.target.value)}
                                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                                />
                                                {form.errors.email ? <p className="mt-1 text-xs text-rose-700">{form.errors.email}</p> : null}
                                            </div>
                                            <div className="sm:col-span-2">
                                                <label className="mb-1 block text-xs font-medium text-[#52525b]">Kata sandi awal</label>
                                                <input
                                                    type="password"
                                                    value={form.data.password}
                                                    onChange={(e) => form.setData('password', e.target.value)}
                                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                                />
                                                {form.errors.password ? <p className="mt-1 text-xs text-rose-700">{form.errors.password}</p> : null}
                                            </div>
                                        </div>
                                    ) : null}
                                </div>
                            ) : null}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488] disabled:opacity-50"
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

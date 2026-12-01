import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import type { Paginated } from '@/types';

interface PenyewaRow {
    penyewa_id: number;
    akun_id: number | null;
    nik: string;
    nama_lengkap: string;
    jenis_kelamin: 'L' | 'P';
    no_hp: string;
    email: string | null;
    pekerjaan: string;
    kontak_darurat_nama: string;
    kontak_darurat_hp: string;
    alamat_asal: string;
    kontrak_count: number;
    akun?: {
        akun_id: number;
        username: string;
        email: string;
        status_aktif: boolean;
    } | null;
}

interface Props {
    penyewa: Paginated<PenyewaRow>;
    filters: { search: string };
}

export default function PenyewaIndex({ penyewa, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<PenyewaRow | null>(null);

    const form = useForm({
        nik: '',
        nama_lengkap: '',
        jenis_kelamin: 'L' as 'L' | 'P',
        no_hp: '',
        email: '',
        pekerjaan: '',
        kontak_darurat_nama: '',
        kontak_darurat_hp: '',
        alamat_asal: '',
        buat_akun: false,
        username: '',
        password: '',
    });

    function openCreate() {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    }

    function openEdit(row: PenyewaRow) {
        setEditing(row);
        form.setData({
            nik: row.nik,
            nama_lengkap: row.nama_lengkap,
            jenis_kelamin: row.jenis_kelamin,
            no_hp: row.no_hp,
            email: row.email ?? '',
            pekerjaan: row.pekerjaan,
            kontak_darurat_nama: row.kontak_darurat_nama,
            kontak_darurat_hp: row.kontak_darurat_hp,
            alamat_asal: row.alamat_asal,
            buat_akun: false,
            username: '',
            password: '',
        });
        form.clearErrors();
        setModalOpen(true);
    }

    function submitForm(e: FormEvent) {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/penyewa/${editing.penyewa_id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/penyewa', {
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/penyewa', { search }, { preserveState: true, replace: true });
    }

    function handleDelete(row: PenyewaRow) {
        if (!window.confirm(`Hapus data penyewa ${row.nama_lengkap}?`)) return;
        router.delete(`/admin/penyewa/${row.penyewa_id}`);
    }

    return (
        <AppLayout
            title="Data penyewa"
            subtitle="Registrasi identitas penghuni, kontak darurat, dan akun portal penyewa."
            actions={
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>Tambah penyewa</span>
                </button>
            }
        >
            <Head title="Data penyewa" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={handleSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari NIK, nama lengkap, atau nomor HP"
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
                                <th className="px-3 py-3">Penyewa</th>
                                <th className="px-3 py-3">NIK</th>
                                <th className="px-3 py-3">Kontak</th>
                                <th className="px-3 py-3">Kontak darurat</th>
                                <th className="px-3 py-3">Akun</th>
                                <th className="px-3 py-3 text-right">Kontrak</th>
                                <th className="px-3 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {penyewa.data.map((row) => (
                                <tr key={row.penyewa_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3">
                                        <p className="font-medium text-[#000000]">{row.nama_lengkap}</p>
                                        <p className="text-xs text-[#52525b]">{row.pekerjaan}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.nik}</td>
                                    <td className="px-3 py-3">
                                        <p className="font-mono-num text-xs text-[#000000]">{row.no_hp}</p>
                                        <p className="text-xs text-[#52525b]">{row.email ?? '-'}</p>
                                    </td>
                                    <td className="px-3 py-3">
                                        <p className="text-xs text-[#000000]">{row.kontak_darurat_nama}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.kontak_darurat_hp}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {row.akun ? row.akun.username : 'Belum ada'}
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                                        {row.kontrak_count}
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
                    {penyewa.data.map((row) => (
                        <div key={row.penyewa_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-medium text-[#000000]">{row.nama_lengkap}</p>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.nik}</p>
                                </div>
                                <span className="font-mono-num text-xs text-[#52525b]">{row.kontrak_count} kontrak</span>
                            </div>
                            <div className="mt-3 space-y-1 text-xs text-[#52525b]">
                                <p>HP: <span className="font-mono-num">{row.no_hp}</span></p>
                                <p>Darurat: {row.kontak_darurat_nama} (<span className="font-mono-num">{row.kontak_darurat_hp}</span>)</p>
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
                    <Pagination links={penyewa.links} total={penyewa.total} />
                </div>
            </div>

            {modalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold">
                                {editing ? 'Ubah data penyewa' : 'Tambah penyewa'}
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
                                    <label className="mb-1 block text-sm font-medium">NIK (16 digit)</label>
                                    <input
                                        type="text"
                                        maxLength={16}
                                        value={form.data.nik}
                                        onChange={(e) => form.setData('nik', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.nik ? <p className="mt-1 text-xs text-rose-700">{form.errors.nik}</p> : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Jenis kelamin</label>
                                    <select
                                        value={form.data.jenis_kelamin}
                                        onChange={(e) => form.setData('jenis_kelamin', e.target.value as 'L' | 'P')}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                    >
                                        <option value="L">Laki-laki</option>
                                        <option value="P">Perempuan</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Nama lengkap</label>
                                <input
                                    type="text"
                                    value={form.data.nama_lengkap}
                                    onChange={(e) => form.setData('nama_lengkap', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">No. HP</label>
                                    <input
                                        type="text"
                                        value={form.data.no_hp}
                                        onChange={(e) => form.setData('no_hp', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Email</label>
                                    <input
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) => form.setData('email', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Pekerjaan</label>
                                <input
                                    type="text"
                                    value={form.data.pekerjaan}
                                    onChange={(e) => form.setData('pekerjaan', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Nama kontak darurat</label>
                                    <input
                                        type="text"
                                        value={form.data.kontak_darurat_nama}
                                        onChange={(e) => form.setData('kontak_darurat_nama', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">HP kontak darurat</label>
                                    <input
                                        type="text"
                                        value={form.data.kontak_darurat_hp}
                                        onChange={(e) => form.setData('kontak_darurat_hp', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Alamat asal</label>
                                <textarea
                                    rows={2}
                                    value={form.data.alamat_asal}
                                    onChange={(e) => form.setData('alamat_asal', e.target.value)}
                                    className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                />
                            </div>

                            {!editing ? (
                                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-4">
                                    <label className="flex items-center gap-2 text-sm font-medium">
                                        <input
                                            type="checkbox"
                                            checked={form.data.buat_akun}
                                            onChange={(e) => form.setData('buat_akun', e.target.checked)}
                                            className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                                        />
                                        <span>Buat akun login portal penyewa</span>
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

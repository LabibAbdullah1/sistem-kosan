import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Eye, KeyRound, Plus, Search, Trash2, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import PasswordInput from '@/Components/PasswordInput';
import PasswordMatchIndicator from '@/Components/PasswordMatchIndicator';
import type { Paginated } from '@/types';

function onlyDigits(val: string): string {
    return val.replace(/\D/g, '');
}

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
    const [createOpen, setCreateOpen] = useState(false);
    const [detailTarget, setDetailTarget] = useState<PenyewaRow | null>(null);
    const [passwordTarget, setPasswordTarget] = useState<PenyewaRow | null>(null);

    const createForm = useForm({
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

    const resetPasswordForm = useForm({
        password: '',
        password_confirmation: '',
    });

    function openCreate() {
        createForm.reset();
        createForm.clearErrors();
        setCreateOpen(true);
    }

    function openResetPassword(row: PenyewaRow) {
        resetPasswordForm.reset();
        resetPasswordForm.clearErrors();
        setPasswordTarget(row);
    }

    function submitCreate(e: FormEvent) {
        e.preventDefault();
        createForm.post('/admin/penyewa', {
            onSuccess: () => setCreateOpen(false),
        });
    }

    function submitResetPassword(e: FormEvent) {
        e.preventDefault();
        if (!passwordTarget) return;
        resetPasswordForm.post(`/admin/penyewa/${passwordTarget.penyewa_id}/reset-password`, {
            onSuccess: () => setPasswordTarget(null),
        });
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
            subtitle="Data identitas hanya dapat dibaca oleh admin. Admin hanya dapat mereset kata sandi akun penyewa."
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
                                                onClick={() => setDetailTarget(row)}
                                                aria-label={`Lihat detail ${row.nama_lengkap}`}
                                                title="Lihat detail (read-only)"
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#000000]"
                                            >
                                                <Eye className="h-4 w-4" strokeWidth={1.5} />
                                            </button>
                                            {row.akun ? (
                                                <button
                                                    type="button"
                                                    onClick={() => openResetPassword(row)}
                                                    aria-label={`Ubah password ${row.nama_lengkap}`}
                                                    title="Ubah kata sandi"
                                                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#000000]"
                                                >
                                                    <KeyRound className="h-4 w-4" strokeWidth={1.5} />
                                                </button>
                                            ) : null}
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(row)}
                                                aria-label={`Hapus ${row.nama_lengkap}`}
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
                                    onClick={() => setDetailTarget(row)}
                                    className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium"
                                >
                                    Detail
                                </button>
                                {row.akun ? (
                                    <button
                                        type="button"
                                        onClick={() => openResetPassword(row)}
                                        className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium"
                                    >
                                        Password
                                    </button>
                                ) : null}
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

            {detailTarget ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-lg font-semibold text-[#000000]">Detail profil penyewa</h2>
                                <p className="text-xs text-[#52525b]">Mode baca saja. Penyewa mengubah data melalui portalnya.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailTarget(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <dl className="divide-y divide-[#e4e4e7] text-sm">
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">Nama lengkap</dt>
                                <dd className="text-right font-medium text-[#000000]">{detailTarget.nama_lengkap}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">NIK</dt>
                                <dd className="font-mono-num text-right text-[#000000]">{detailTarget.nik}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">Jenis kelamin</dt>
                                <dd className="text-right text-[#000000]">
                                    {detailTarget.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">No. HP</dt>
                                <dd className="font-mono-num text-right text-[#000000]">{detailTarget.no_hp}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">Email</dt>
                                <dd className="text-right text-[#000000]">{detailTarget.email ?? '-'}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">Pekerjaan</dt>
                                <dd className="text-right text-[#000000]">{detailTarget.pekerjaan}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">Kontak darurat</dt>
                                <dd className="text-right text-[#000000]">
                                    {detailTarget.kontak_darurat_nama} (
                                    <span className="font-mono-num">{detailTarget.kontak_darurat_hp}</span>)
                                </dd>
                            </div>
                            <div className="py-2">
                                <dt className="text-[#52525b]">Alamat asal</dt>
                                <dd className="mt-1 text-[#000000]">{detailTarget.alamat_asal}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-2">
                                <dt className="text-[#52525b]">Username akun</dt>
                                <dd className="font-mono-num text-right text-[#000000]">
                                    {detailTarget.akun?.username ?? 'Belum ada'}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>
            ) : null}

            {passwordTarget ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="w-full max-w-md rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-lg font-semibold text-[#000000]">Reset kata sandi penyewa</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">
                                    {passwordTarget.nama_lengkap} · @{passwordTarget.akun?.username}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPasswordTarget(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <p className="mb-4 rounded-[5px] bg-[#fafafa] p-3 text-xs text-[#52525b]">
                            Kata sandi lama penyewa tidak dapat dilihat oleh admin. Masukkan kata sandi baru untuk menggantinya.
                        </p>

                        <form onSubmit={submitResetPassword} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Kata sandi baru (min. 6 karakter)</label>
                                <PasswordInput
                                    value={resetPasswordForm.data.password}
                                    onValueChange={(val) => resetPasswordForm.setData('password', val)}
                                    autoComplete="new-password"
                                />
                                {resetPasswordForm.errors.password ? (
                                    <p className="mt-1 text-xs text-rose-700">{resetPasswordForm.errors.password}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Konfirmasi kata sandi baru</label>
                                <PasswordInput
                                    value={resetPasswordForm.data.password_confirmation}
                                    onValueChange={(val) => resetPasswordForm.setData('password_confirmation', val)}
                                    autoComplete="new-password"
                                />
                            </div>

                            <PasswordMatchIndicator
                                password={resetPasswordForm.data.password}
                                confirmation={resetPasswordForm.data.password_confirmation}
                            />

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setPasswordTarget(null)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={resetPasswordForm.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {resetPasswordForm.processing ? 'Menyimpan...' : 'Perbarui kata sandi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}

            {createOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold">Tambah penyewa</h2>
                            <button
                                type="button"
                                onClick={() => setCreateOpen(false)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <form onSubmit={submitCreate} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">NIK (16 digit angka)</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={16}
                                        value={createForm.data.nik}
                                        onChange={(e) => createForm.setData('nik', onlyDigits(e.target.value))}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {createForm.errors.nik ? <p className="mt-1 text-xs text-rose-700">{createForm.errors.nik}</p> : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Jenis kelamin</label>
                                    <select
                                        value={createForm.data.jenis_kelamin}
                                        onChange={(e) => createForm.setData('jenis_kelamin', e.target.value as 'L' | 'P')}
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
                                    value={createForm.data.nama_lengkap}
                                    onChange={(e) => createForm.setData('nama_lengkap', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">No. HP (angka)</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={20}
                                        value={createForm.data.no_hp}
                                        onChange={(e) => createForm.setData('no_hp', onlyDigits(e.target.value))}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {createForm.errors.no_hp ? <p className="mt-1 text-xs text-rose-700">{createForm.errors.no_hp}</p> : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Email</label>
                                    <input
                                        type="email"
                                        value={createForm.data.email}
                                        onChange={(e) => createForm.setData('email', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Pekerjaan</label>
                                <input
                                    type="text"
                                    value={createForm.data.pekerjaan}
                                    onChange={(e) => createForm.setData('pekerjaan', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Nama kontak darurat</label>
                                    <input
                                        type="text"
                                        value={createForm.data.kontak_darurat_nama}
                                        onChange={(e) => createForm.setData('kontak_darurat_nama', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">HP kontak darurat (angka)</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={20}
                                        value={createForm.data.kontak_darurat_hp}
                                        onChange={(e) => createForm.setData('kontak_darurat_hp', onlyDigits(e.target.value))}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {createForm.errors.kontak_darurat_hp ? (
                                        <p className="mt-1 text-xs text-rose-700">{createForm.errors.kontak_darurat_hp}</p>
                                    ) : null}
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Alamat asal</label>
                                <textarea
                                    rows={2}
                                    value={createForm.data.alamat_asal}
                                    onChange={(e) => createForm.setData('alamat_asal', e.target.value)}
                                    className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                />
                            </div>

                            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-4">
                                <label className="flex items-center gap-2 text-sm font-medium">
                                    <input
                                        type="checkbox"
                                        checked={createForm.data.buat_akun}
                                        onChange={(e) => createForm.setData('buat_akun', e.target.checked)}
                                        className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                                    />
                                    <span>Buat akun login portal penyewa</span>
                                </label>

                                {createForm.data.buat_akun ? (
                                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-[#52525b]">Username</label>
                                            <input
                                                type="text"
                                                value={createForm.data.username}
                                                onChange={(e) => createForm.setData('username', e.target.value)}
                                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                            />
                                            {createForm.errors.username ? (
                                                <p className="mt-1 text-xs text-rose-700">{createForm.errors.username}</p>
                                            ) : null}
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-[#52525b]">
                                                Kata sandi awal (min. 6)
                                            </label>
                                            <PasswordInput
                                                value={createForm.data.password}
                                                onValueChange={(val) => createForm.setData('password', val)}
                                            />
                                            {createForm.errors.password ? (
                                                <p className="mt-1 text-xs text-rose-700">{createForm.errors.password}</p>
                                            ) : null}
                                        </div>
                                    </div>
                                ) : null}
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setCreateOpen(false)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {createForm.processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AppLayout>
    );
}

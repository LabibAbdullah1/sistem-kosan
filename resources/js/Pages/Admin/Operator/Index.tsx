import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import PasswordInput from '@/Components/PasswordInput';
import PasswordMatchIndicator from '@/Components/PasswordMatchIndicator';
import StatusBadge from '@/Components/StatusBadge';
import type { Paginated } from '@/types';

interface OperatorRow {
    akun_id: number;
    nama_lengkap: string;
    username: string;
    email: string;
    status_aktif: boolean;
}

interface Props {
    operators: Paginated<OperatorRow>;
    filters: { search: string };
}

export default function OperatorIndex({ operators, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<OperatorRow | null>(null);

    const form = useForm({
        nama_lengkap: '',
        username: '',
        email: '',
        status_aktif: true,
        password: '',
        password_confirmation: '',
    });

    function openCreate() {
        setEditing(null);
        form.reset();
        form.setData('status_aktif', true);
        form.clearErrors();
        setModalOpen(true);
    }

    function openEdit(row: OperatorRow) {
        setEditing(row);
        form.setData({
            nama_lengkap: row.nama_lengkap,
            username: row.username,
            email: row.email,
            status_aktif: Boolean(row.status_aktif),
            password: '',
            password_confirmation: '',
        });
        form.clearErrors();
        setModalOpen(true);
    }

    function submitForm(e: FormEvent) {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/operator/${editing.akun_id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/operator', {
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/operator', { search }, { preserveState: true, replace: true });
    }

    function toggleStatus(row: OperatorRow) {
        router.patch(`/admin/operator/${row.akun_id}/status`);
    }

    function handleDelete(row: OperatorRow) {
        if (!window.confirm(`Hapus akun operator ${row.nama_lengkap} (${row.username})?`)) return;
        router.delete(`/admin/operator/${row.akun_id}`);
    }

    return (
        <AppLayout
            title="Manajemen akun operator"
            subtitle="Kelola akun petugas operasional (tambah, ubah, aktif/nonaktif, dan hapus) khusus Admin."
            actions={
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>Tambah operator</span>
                </button>
            }
        >
            <Head title="Akun operator" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={handleSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, username, atau email operator"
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
                                <th className="px-3 py-3">Nama lengkap</th>
                                <th className="px-3 py-3">Username</th>
                                <th className="px-3 py-3">Email</th>
                                <th className="px-3 py-3">Status</th>
                                <th className="px-3 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {operators.data.map((row) => (
                                <tr key={row.akun_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-medium text-[#000000]">{row.nama_lengkap}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.username}</td>
                                    <td className="px-3 py-3 text-sm text-[#52525b]">{row.email}</td>
                                    <td className="px-3 py-3">
                                        <StatusBadge
                                            status={row.status_aktif ? 'AKTIF' : 'NONAKTIF'}
                                            label={row.status_aktif ? 'Aktif' : 'Nonaktif'}
                                        />
                                    </td>
                                    <td className="px-3 py-3 text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => toggleStatus(row)}
                                                className="min-h-[36px] rounded-[5px] border border-[#e4e4e7] px-3 text-xs font-medium hover:bg-[#f4f4f6]"
                                            >
                                                {row.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEdit(row)}
                                                aria-label={`Ubah ${row.username}`}
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#000000]"
                                            >
                                                <Pencil className="h-4 w-4" strokeWidth={1.5} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(row)}
                                                aria-label={`Hapus ${row.username}`}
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
                    {operators.data.map((row) => (
                        <div key={row.akun_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-medium text-[#000000]">{row.nama_lengkap}</p>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.username}</p>
                                </div>
                                <StatusBadge
                                    status={row.status_aktif ? 'AKTIF' : 'NONAKTIF'}
                                    label={row.status_aktif ? 'Aktif' : 'Nonaktif'}
                                />
                            </div>
                            <p className="mt-2 text-xs text-[#52525b]">{row.email}</p>
                            <div className="mt-3 flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => openEdit(row)}
                                    className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium"
                                >
                                    Ubah
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleStatus(row)}
                                    className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] text-sm font-medium"
                                >
                                    {row.status_aktif ? 'Nonaktif' : 'Aktifkan'}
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
                    <Pagination links={operators.links} total={operators.total} />
                </div>
            </div>

            {modalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold text-[#000000]">
                                {editing ? 'Ubah akun operator' : 'Tambah akun operator'}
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
                                <label className="mb-1 block text-sm font-medium">Nama lengkap</label>
                                <input
                                    type="text"
                                    value={form.data.nama_lengkap}
                                    onChange={(e) => form.setData('nama_lengkap', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                                {form.errors.nama_lengkap ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.nama_lengkap}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Username</label>
                                <input
                                    type="text"
                                    value={form.data.username}
                                    onChange={(e) => form.setData('username', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {form.errors.username ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.username}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Email</label>
                                <input
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                                {form.errors.email ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.email}</p>
                                ) : null}
                            </div>

                            {editing ? (
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={form.data.status_aktif}
                                        onChange={(e) => form.setData('status_aktif', e.target.checked)}
                                        className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                                    />
                                    <span>Akun aktif (dapat login)</span>
                                </label>
                            ) : null}

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    {editing ? 'Kata sandi baru (opsional, min. 6)' : 'Kata sandi (min. 6 karakter)'}
                                </label>
                                <PasswordInput
                                    value={form.data.password}
                                    onValueChange={(val) => form.setData('password', val)}
                                    autoComplete="new-password"
                                />
                                {form.errors.password ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.password}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Konfirmasi kata sandi</label>
                                <PasswordInput
                                    value={form.data.password_confirmation}
                                    onValueChange={(val) => form.setData('password_confirmation', val)}
                                    autoComplete="new-password"
                                />
                            </div>

                            <PasswordMatchIndicator
                                password={form.data.password}
                                confirmation={form.data.password_confirmation}
                            />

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

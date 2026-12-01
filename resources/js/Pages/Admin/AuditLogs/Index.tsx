import { useState, type FormEvent } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import type { Paginated } from '@/types';

interface AuditRow {
    log_id: number;
    waktu_kejadian: string;
    nama_tabel: string;
    aksi: 'INSERT' | 'UPDATE' | 'DELETE' | 'SYSTEM_EVENT';
    id_referensi: string;
    nilai_lama: string | null;
    nilai_baru: string | null;
    akun?: { username: string; nama_lengkap: string; peran: string } | null;
}

interface Props {
    logs: Paginated<AuditRow>;
    filters: { nama_tabel: string; aksi: string; search: string };
}

export default function AuditLogsIndex({ logs, filters }: Props) {
    const [namaTabel, setNamaTabel] = useState(filters.nama_tabel ?? '');
    const [aksi, setAksi] = useState(filters.aksi ?? '');
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/admin/audit-logs',
            { nama_tabel: namaTabel, aksi, search },
            { preserveState: true, replace: true }
        );
    }

    return (
        <AppLayout
            title="Audit log sistem"
            subtitle="Catatan kronologis dari tabel partisi log_aktivitas_sistem (khusus Admin)."
        >
            <Head title="Audit log sistem" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari ID referensi atau payload"
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-3 text-sm sm:col-span-2"
                    />
                    <select
                        value={namaTabel}
                        onChange={(e) => setNamaTabel(e.target.value)}
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                    >
                        <option value="">Semua tabel</option>
                        <option value="kontrak_sewa">kontrak_sewa</option>
                        <option value="tagihan_bulanan">tagihan_bulanan</option>
                        <option value="pembayaran_tagihan">pembayaran_tagihan</option>
                        <option value="keluhan_penyewa">keluhan_penyewa</option>
                    </select>
                    <div className="flex gap-2">
                        <select
                            value={aksi}
                            onChange={(e) => setAksi(e.target.value)}
                            className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                        >
                            <option value="">Semua aksi</option>
                            <option value="INSERT">INSERT</option>
                            <option value="UPDATE">UPDATE</option>
                            <option value="DELETE">DELETE</option>
                            <option value="SYSTEM_EVENT">SYSTEM_EVENT</option>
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
                                <th className="px-3 py-3">Waktu</th>
                                <th className="px-3 py-3">Pelaku</th>
                                <th className="px-3 py-3">Tabel</th>
                                <th className="px-3 py-3">Aksi</th>
                                <th className="px-3 py-3">Ref</th>
                                <th className="px-3 py-3">Perubahan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {logs.data.map((row) => (
                                <tr key={row.log_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.waktu_kejadian}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs">
                                        {row.akun ? `${row.akun.username} (${row.akun.peran})` : 'SYSTEM'}
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs">{row.nama_tabel}</td>
                                    <td className="px-3 py-3">
                                        <StatusBadge status={row.aksi} />
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs">{row.id_referensi}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {row.nilai_lama ? <div>Lama: {row.nilai_lama}</div> : null}
                                        {row.nilai_baru ? <div className="text-[#000000]">{row.nilai_baru}</div> : null}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {logs.data.map((row) => (
                        <div key={row.log_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-center justify-between">
                                <span className="font-mono-num text-xs text-[#8e8ea0]">{row.nama_tabel}</span>
                                <StatusBadge status={row.aksi} />
                            </div>
                            <p className="mt-1 font-mono-num text-xs text-[#000000]">{row.nilai_baru ?? '-'}</p>
                            <p className="mt-1 font-mono-num text-xs text-[#52525b]">{row.waktu_kejadian}</p>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={logs.links} total={logs.total} />
                </div>
            </div>
        </AppLayout>
    );
}

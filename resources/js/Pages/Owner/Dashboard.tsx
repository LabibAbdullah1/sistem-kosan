import { useState, type FormEvent } from 'react';
import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface OwnerPenghuniRow {
    pemilik_id: number;
    nama_pemilik: string;
    kode_kamar: string;
    nama_kamar: string;
    nomor_kontrak: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    status_kontrak: string;
    nama_penyewa: string;
    nik_tersamar: string;
    no_hp_penyewa: string;
}

interface Props {
    penghuni: Paginated<OwnerPenghuniRow>;
    ringkasan: { total_kontrak: number; kontrak_aktif: number } | null;
    filters: { search: string };
}

export default function OwnerDashboard({ penghuni, ringkasan, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        router.get('/owner/dashboard', { search }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Portal pemilik properti"
            subtitle="Data penghuni terisolasi per pemilik melalui vw_penyewa_per_pemilik."
        >
            <Head title="Portal pemilik" />

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Total kontrak di properti Anda</p>
                    <p className="mt-2 font-mono-num text-3xl font-semibold text-[#000000]">
                        {ringkasan?.total_kontrak ?? 0}
                    </p>
                </div>
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Kontrak aktif saat ini</p>
                    <p className="mt-2 font-mono-num text-3xl font-semibold text-[#000000]">
                        {ringkasan?.kontrak_aktif ?? 0}
                    </p>
                </div>
            </div>

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={handleSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama penyewa, kode kamar, atau nomor kontrak"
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
                                <th className="px-3 py-3">Kamar</th>
                                <th className="px-3 py-3">Nomor kontrak</th>
                                <th className="px-3 py-3">Penyewa</th>
                                <th className="px-3 py-3">NIK tersamar</th>
                                <th className="px-3 py-3">Periode sewa</th>
                                <th className="px-3 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {penghuni.data.map((row, idx) => (
                                <tr key={`${row.nomor_kontrak}-${idx}`} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3">
                                        <p className="font-mono-num font-medium">{row.kode_kamar}</p>
                                        <p className="text-xs text-[#52525b]">{row.nama_kamar}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs">{row.nomor_kontrak}</td>
                                    <td className="px-3 py-3">
                                        <p className="font-medium">{row.nama_penyewa}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.no_hp_penyewa}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.nik_tersamar}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {formatTanggal(row.tanggal_mulai)} - {formatTanggal(row.tanggal_selesai)}
                                    </td>
                                    <td className="px-3 py-3">
                                        <StatusBadge status={row.status_kontrak} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {penghuni.data.map((row, idx) => (
                        <div key={`${row.nomor_kontrak}-${idx}`} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_kamar}</p>
                                    <p className="font-medium">{row.nama_penyewa}</p>
                                </div>
                                <StatusBadge status={row.status_kontrak} />
                            </div>
                            <p className="mt-2 font-mono-num text-xs text-[#52525b]">
                                {row.nomor_kontrak} · {row.nik_tersamar}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={penghuni.links} total={penghuni.total} />
                </div>
            </div>
        </AppLayout>
    );
}

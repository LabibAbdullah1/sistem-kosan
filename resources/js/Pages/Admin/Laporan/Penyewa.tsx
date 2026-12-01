import { useState, type FormEvent } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import { formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface PenyewaTerbatasRow {
    penyewa_id: number;
    nik_tersamar: string;
    nama_lengkap: string;
    jenis_kelamin: string;
    no_hp_tersamar: string;
    pekerjaan: string;
    dibuat_pada: string;
}

interface Props {
    rows: Paginated<PenyewaTerbatasRow>;
    filters: { search: string };
}

export default function PenyewaLaporan({ rows, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/laporan/penyewa', { search }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Direktori penyewa tersamar"
            subtitle="NIK dan nomor HP dimasking langsung oleh database melalui vw_penyewa_terbatas (koneksi kos_laporan)."
        >
            <Head title="Penyewa tersamar" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama atau pekerjaan penyewa"
                        className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                    />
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
                                <th className="px-3 py-3">NIK tersamar</th>
                                <th className="px-3 py-3">No. HP tersamar</th>
                                <th className="px-3 py-3">Pekerjaan</th>
                                <th className="px-3 py-3">Terdaftar</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {rows.data.map((row) => (
                                <tr key={row.penyewa_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-medium">{row.nama_lengkap}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.nik_tersamar}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.no_hp_tersamar}</td>
                                    <td className="px-3 py-3 text-[#52525b]">{row.pekerjaan}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {formatTanggal(row.dibuat_pada)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {rows.data.map((row) => (
                        <div key={row.penyewa_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <p className="font-medium">{row.nama_lengkap}</p>
                            <p className="text-xs text-[#52525b]">{row.pekerjaan}</p>
                            <p className="mt-2 font-mono-num text-xs text-[#8e8ea0]">
                                {row.nik_tersamar} · {row.no_hp_tersamar}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={rows.links} total={rows.total} />
                </div>
            </div>
        </AppLayout>
    );
}

import { useState, type FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface PiutangRow {
    tagihan_id: number;
    nomor_tagihan: string;
    periode_bulan: string;
    nomor_kontrak: string;
    kode_kamar: string;
    nama_penyewa: string;
    tanggal_jatuh_tempo: string;
    hari_tunggakan: number;
    kategori_umur_piutang: string;
    sisa_tagihan: number;
    status_tagihan: string;
}

interface Props {
    rows: Paginated<PiutangRow>;
    ringkasan: Array<{ kategori_umur_piutang: string; jumlah: number; total_sisa: number }>;
    filters: { kategori_umur_piutang: string; search: string };
}

export default function PiutangLaporan({ rows, ringkasan, filters }: Props) {
    const [kategori, setKategori] = useState(filters.kategori_umur_piutang ?? '');
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/admin/laporan/piutang',
            { kategori_umur_piutang: kategori, search },
            { preserveState: true, replace: true }
        );
    }

    return (
        <AppLayout
            title="Laporan umur piutang"
            subtitle="Analisis piutang tertunggak dari vw_umur_piutang (koneksi kos_laporan)."
        >
            <Head title="Umur piutang" />

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {['0-30 Hari', '31-60 Hari', '> 60 Hari'].map((bucket) => {
                    const found = ringkasan.find((r) => r.kategori_umur_piutang === bucket);
                    return (
                        <div key={bucket} className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                            <p className="font-mono-num text-xs font-medium text-[#52525b]">{bucket}</p>
                            <p className="mt-2 font-mono-num text-xl font-semibold">
                                {formatRupiah(found?.total_sisa ?? 0)}
                            </p>
                            <p className="mt-1 font-mono-num text-xs text-[#8e8ea0]">
                                {found?.jumlah ?? 0} tagihan
                            </p>
                        </div>
                    );
                })}
            </div>

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nomor tagihan, kamar, atau penyewa"
                        className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                    />
                    <select
                        value={kategori}
                        onChange={(e) => setKategori(e.target.value)}
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                    >
                        <option value="">Semua umur piutang</option>
                        <option value="0-30 Hari">0-30 Hari</option>
                        <option value="31-60 Hari">31-60 Hari</option>
                        <option value="> 60 Hari">&gt; 60 Hari</option>
                    </select>
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                    >
                        Filter
                    </button>
                </form>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Tagihan</th>
                                <th className="px-3 py-3">Penyewa & kamar</th>
                                <th className="px-3 py-3">Jatuh tempo</th>
                                <th className="px-3 py-3 text-right">Tunggakan</th>
                                <th className="px-3 py-3">Kategori</th>
                                <th className="px-3 py-3 text-right">Sisa piutang</th>
                                <th className="px-3 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {rows.data.map((row) => (
                                <tr key={row.tagihan_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3">
                                        <Link href={`/admin/tagihan/${row.tagihan_id}`} className="font-mono-num font-medium underline">
                                            {row.nomor_tagihan}
                                        </Link>
                                    </td>
                                    <td className="px-3 py-3">
                                        <p className="font-medium">{row.nama_penyewa}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.kode_kamar}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {formatTanggal(row.tanggal_jatuh_tempo)}
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num">{row.hari_tunggakan} hr</td>
                                    <td className="px-3 py-3 font-mono-num text-xs">{row.kategori_umur_piutang}</td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                                        {formatRupiah(row.sisa_tagihan)}
                                    </td>
                                    <td className="px-3 py-3">
                                        <StatusBadge status={row.status_tagihan} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {rows.data.map((row) => (
                        <div key={row.tagihan_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.nomor_tagihan}</p>
                                    <p className="font-medium">{row.nama_penyewa}</p>
                                </div>
                                <StatusBadge status={row.status_tagihan} />
                            </div>
                            <div className="mt-2 flex justify-between text-xs">
                                <span className="font-mono-num text-[#52525b]">{row.kategori_umur_piutang}</span>
                                <span className="font-mono-num font-medium">{formatRupiah(row.sisa_tagihan)}</span>
                            </div>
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
